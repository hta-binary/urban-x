import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";
import fs from "fs/promises";
import TelegramBot from "node-telegram-bot-api";

dotenv.config();

const DB_FILE = path.join(process.cwd(), 'orders.json');
const PROMO_FILE = path.join(process.cwd(), 'promos.json');

// Initialize local JSON database
async function initDb() {
  try {
    await fs.access(DB_FILE);
  } catch {
    await fs.writeFile(DB_FILE, JSON.stringify({ orders: {} }, null, 2));
  }
  
  try {
    await fs.access(PROMO_FILE);
  } catch {
    await fs.writeFile(PROMO_FILE, JSON.stringify({ promos: {} }, null, 2));
  }
}

async function getPromo(code: string) {
  const data = JSON.parse(await fs.readFile(PROMO_FILE, 'utf-8'));
  return data.promos[code.toUpperCase()];
}

async function getAllPromos() {
  const data = JSON.parse(await fs.readFile(PROMO_FILE, 'utf-8'));
  return data.promos;
}

async function savePromo(code: string, discount: number) {
  const data = JSON.parse(await fs.readFile(PROMO_FILE, 'utf-8'));
  data.promos[code.toUpperCase()] = { discount };
  await fs.writeFile(PROMO_FILE, JSON.stringify(data, null, 2));
}

async function deletePromo(code: string) {
  const data = JSON.parse(await fs.readFile(PROMO_FILE, 'utf-8'));
  delete data.promos[code.toUpperCase()];
  await fs.writeFile(PROMO_FILE, JSON.stringify(data, null, 2));
}

async function getOrder(id: string) {
  const data = JSON.parse(await fs.readFile(DB_FILE, 'utf-8'));
  return data.orders[id];
}

async function saveOrder(order: any) {
  const data = JSON.parse(await fs.readFile(DB_FILE, 'utf-8'));
  data.orders[order.id] = order;
  await fs.writeFile(DB_FILE, JSON.stringify(data, null, 2));
}

// Helper to format telegram text
function formatTelegramOrderText(orderData: any, newStatus: string) {
  const customerInfo = JSON.parse(orderData.customer_info);
  const items = JSON.parse(orderData.items);
  
  const itemsText = items.map((item: any) => `• *${item.product.name}*\n  Size: \`${item.selectedSize}\` | Qty: \`${item.quantity}\` | ৳${(item.product.price * item.quantity).toFixed(0)} BDT`).join('\n');
      
  return `🛍️ *NEW T-SHIRT ORDER RECEIVED!*\n` +
         `━━━━━━━━━━━━━━━━━━━━━━━━\n\n` +
         `👤 *CUSTOMER INFORMATION:*\n` +
         `• *Name:* ${customerInfo.fullName}\n` +
         `• *Phone:* \`${customerInfo.phoneNumber}\` [Call/WhatsApp]\n` +
         `• *Address:* ${customerInfo.address}\n` +
         `• *Zone:* ${customerInfo.deliveryArea === 'dhaka' ? '🏙️ Inside Dhaka / Gazipur' : '🇧🇩 Outside Dhaka / Nationwide'}\n` +
         (customerInfo.customerNote && customerInfo.customerNote.trim() ? `• *Special Note:* _${customerInfo.customerNote}_\n` : '') +
         `\n📦 *PRODUCTS ORDERED:*\n${itemsText}\n\n` +
         `━━━━━━━━━━━━━━━━━━━━━━━━\n` +
         `💵 *Retail Subtotal:* ৳${customerInfo.subtotal.toFixed(0)}\n` +
         (customerInfo.discount > 0 ? `🎁 *Bundle/Promo Savings:* -৳${customerInfo.discount.toFixed(0)}\n` : '') +
         `🚚 *Shipping Fee:* ৳${customerInfo.shippingCost.toFixed(0)}\n` +
         `💰 *GRAND TOTAL:* ৳${orderData.total_price.toFixed(0)} BDT\n` +
         `━━━━━━━━━━━━━━━━━━━━━━━━\n` +
         `🎫 *Order reference ID:* \`${orderData.id}\`\n` +
         `📅 *Timestamp:* ${new Date(orderData.created_at).toLocaleString('en-US', { timeZone: 'Asia/Dhaka' })}\n` +
         `⚡ _Status: ${newStatus}_`;
}

function getKeyboard(orderId: string) {
  return {
    inline_keyboard: [
      [
        { text: "🚚 Mark Shipped", callback_data: `status_shipped_${orderId}` },
        { text: "✅ Mark Delivered", callback_data: `status_delivered_${orderId}` }
      ],
      [
        { text: "❌ Cancel Order", callback_data: `status_canceled_${orderId}` }
      ]
    ]
  };
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware to parse JSON bodies
  app.use(express.json());

  await initDb();

  const botToken = process.env.TELEGRAM_BOT_TOKEN || "";
  const chatId = process.env.TELEGRAM_CHAT_ID || "";
  
  // Initialize Telegram Bot if token exists
  let bot: TelegramBot | null = null;
  if (botToken) {
    bot = new TelegramBot(botToken, { polling: true });
    
    // Listen for inline button clicks
    bot.on('callback_query', async (query) => {
      const data = query.data;
      if (!data || !query.message) return;
      
      const parts = data.split('_');
      if (parts.length >= 3 && parts[0] === 'status') {
        const action = parts[1]; // 'shipped', 'delivered', 'canceled'
        const orderId = parts.slice(2).join('_');
        
        let newStatus = '';
        let newEmoji = '';
        if (action === 'shipped') { newStatus = 'Shipped'; newEmoji = '🚚'; }
        else if (action === 'delivered') { newStatus = 'Delivered'; newEmoji = '✅'; }
        else if (action === 'canceled') { newStatus = 'Canceled'; newEmoji = '❌'; }
        
        if (newStatus) {
          try {
            // Update database
            const orderData = await getOrder(orderId);
            if (orderData) {
              orderData.status = newStatus;
              await saveOrder(orderData);
              
              const newText = formatTelegramOrderText(orderData, `${newEmoji} ${newStatus}`);
              
              await bot.editMessageText(newText, {
                chat_id: query.message.chat.id,
                message_id: query.message.message_id,
                parse_mode: 'Markdown',
                reply_markup: getKeyboard(orderId)
              });
            }
            
            bot.answerCallbackQuery(query.id, { text: `Order marked as ${newStatus}` });
          } catch(e) {
            console.error("Error updating order:", e);
            bot.answerCallbackQuery(query.id, { text: `Error updating order`, show_alert: true });
          }
        }
      }
    });

    // Promo Code Bot Commands
    bot.onText(/^\/addpromo (\w+) (\d+)$/i, async (msg, match) => {
      if (!match) return;
      const code = match[1];
      const amount = parseInt(match[2], 10);
      try {
        await savePromo(code, amount);
        bot!.sendMessage(msg.chat.id, `✅ *Promo Code Added*\nCode: \`${code.toUpperCase()}\`\nDiscount: ৳${amount}`, { parse_mode: 'Markdown' });
      } catch (err) {
        bot!.sendMessage(msg.chat.id, `❌ Error adding promo code.`);
      }
    });

    bot.onText(/^\/delpromo (\w+)$/i, async (msg, match) => {
      if (!match) return;
      const code = match[1];
      try {
        await deletePromo(code);
        bot!.sendMessage(msg.chat.id, `🗑️ Promo code \`${code.toUpperCase()}\` deleted.`, { parse_mode: 'Markdown' });
      } catch (err) {
        bot!.sendMessage(msg.chat.id, `❌ Error deleting promo code.`);
      }
    });

    bot.onText(/^\/listpromo$/i, async (msg) => {
      try {
        const promos = await getAllPromos();
        const keys = Object.keys(promos);
        if (keys.length === 0) {
          bot!.sendMessage(msg.chat.id, `No active promo codes.`);
          return;
        }
        let text = `🎫 *Active Promo Codes:*\n\n`;
        keys.forEach(k => {
          text += `• \`${k}\` : ৳${promos[k].discount} off\n`;
        });
        bot!.sendMessage(msg.chat.id, text, { parse_mode: 'Markdown' });
      } catch (err) {
        bot!.sendMessage(msg.chat.id, `❌ Error listing promo codes.`);
      }
    });
  }

  // API endpoint for telegram orders
  app.post("/api/telegram-order", async (req, res) => {
    try {
      const { order, items, fullName, phoneNumber, address, deliveryArea, customerNote, subtotal, discount, shippingCost, total } = req.body;
      
      // Handle missing credentials elegantly so they can configure them in the UI
      if (!botToken || !chatId || botToken.trim() === "" || chatId.trim() === "") {
        return res.status(412).json({ 
          success: false, 
          error: "CREDENTIALS_MISSING",
          message: "Telegram Bot Token or Chat ID is not configured on the server."
        });
      }

      // Save to JSON Database
      const customerInfo = { fullName, phoneNumber, address, deliveryArea, customerNote, subtotal, discount, shippingCost };
      
      const orderRecord = {
        id: order.id,
        customer_info: JSON.stringify(customerInfo),
        items: JSON.stringify(items),
        total_price: total,
        status: 'Pending',
        telegram_message_id: null as string | null,
        created_at: new Date().toISOString()
      };
      
      await saveOrder(orderRecord);

      // Format a gorgeous Markdown message for Telegram
      const text = formatTelegramOrderText(orderRecord, '⏳ Pending Drop Verification');

      // Send via node-telegram-bot-api
      if (bot) {
        const msg = await bot.sendMessage(chatId, text, {
          parse_mode: 'Markdown',
          reply_markup: getKeyboard(order.id)
        });
        
        // Save message ID if needed
        orderRecord.telegram_message_id = msg.message_id.toString();
        await saveOrder(orderRecord);
      }

      return res.json({ success: true, message: "Order successfully saved and pushed to Telegram channel!" });
    } catch (err: any) {
      console.error("Failed to process order:", err);
      return res.status(500).json({
        success: false,
        error: "INTERNAL_SERVER_ERROR",
        message: err.message || "An unexpected server error occurred."
      });
    }
  });

  // Track order API endpoint
  app.get("/api/track/:query", async (req, res) => {
    try {
      const query = req.params.query.trim();
      const data = JSON.parse(await fs.readFile(DB_FILE, 'utf-8'));
      const allOrders = Object.values(data.orders) as any[];

      const matchedOrders = allOrders.filter(order => {
        if (order.id === query) return true;
        try {
          const customerInfo = JSON.parse(order.customer_info);
          const phone = customerInfo.phoneNumber || '';
          const cleanQuery = query.replace(/[\s-+]/g, '');
          const cleanPhone = phone.replace(/[\s-+]/g, '');
          if (cleanQuery.length >= 4 && cleanPhone && (cleanPhone.includes(cleanQuery) || cleanQuery.includes(cleanPhone))) return true;
        } catch (e) {}
        return false;
      });

      if (matchedOrders.length === 0) {
        return res.status(404).json({ success: false, message: "Order not found. Please check your details." });
      }

      matchedOrders.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

      return res.json({ 
        success: true, 
        orders: matchedOrders.map(order => ({
          id: order.id,
          status: order.status,
          created_at: order.created_at,
          total_price: order.total_price,
          customer_info: JSON.parse(order.customer_info),
          items: JSON.parse(order.items)
        }))
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, message: err.message });
    }
  });

  // Promo code validation API
  app.post("/api/promo/validate", async (req, res) => {
    try {
      const { code } = req.body;
      if (!code) return res.status(400).json({ success: false, message: "No code provided" });
      
      const promo = await getPromo(code);
      if (promo) {
        return res.json({ success: true, discount: promo.discount });
      } else {
        return res.status(404).json({ success: false, message: "Invalid promo code" });
      }
    } catch (err: any) {
      return res.status(500).json({ success: false, message: "Server error" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
