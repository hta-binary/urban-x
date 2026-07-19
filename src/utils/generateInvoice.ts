import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

export interface InvoiceOrder {
  id: string;
  status?: string;
  created_at?: string;
  date?: string;
  total_price?: number;
  total?: number;
  subtotal?: number;
  shippingCost?: number;
  shipping?: number;
  discount?: number;
  customer_info?: any;
  shippingDetails?: any;
  items: any[];
  payment_method?: string;
  trx_id?: string;
  trackingNumber?: string;
  customer_note?: string;
  delivery_area?: string;
}

// ---------------------------------------------------------------------------
// Helper: render a line of text (which may contain Bangla/Unicode) onto a
// hidden <canvas>, then return it as a PNG data-URL.  The browser's canvas
// handles all complex-script shaping natively, so conjuncts / matras render
// correctly — something jsPDF cannot do with its built-in font engine.
// ---------------------------------------------------------------------------
function renderBanglaToImage(
  text: string,
  fontSize: number = 14,
  fontWeight: string = 'normal',
  color: string = '#27272a',
  maxWidth: number = 520,
): { dataUrl: string; width: number; height: number } {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d')!;

  const fontFamily = "'Noto Sans Bengali', 'Hind Siliguri', 'Kalpurush', 'SolaimanLipi', 'Arial Unicode MS', sans-serif";
  ctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;

  // Measure and wrap text
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let currentLine = '';
  for (const word of words) {
    const testLine = currentLine ? `${currentLine} ${word}` : word;
    if (ctx.measureText(testLine).width <= maxWidth) {
      currentLine = testLine;
    } else {
      if (currentLine) lines.push(currentLine);
      currentLine = word;
    }
  }
  if (currentLine) lines.push(currentLine);

  const lineHeight = fontSize * 1.5;
  const totalHeight = Math.ceil(lines.length * lineHeight + 4);
  const totalWidth = Math.ceil(Math.max(...lines.map(l => ctx.measureText(l).width), 10) + 4);

  canvas.width = totalWidth * 2; // 2x for retina sharpness
  canvas.height = totalHeight * 2;
  ctx.scale(2, 2);

  ctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
  ctx.fillStyle = color;
  ctx.textBaseline = 'top';

  lines.forEach((line, i) => {
    ctx.fillText(line, 0, i * lineHeight + 2);
  });

  return {
    dataUrl: canvas.toDataURL('image/png'),
    width: totalWidth,
    height: totalHeight,
  };
}

// Helper: does a string contain any Bangla characters?
function hasBangla(text: string): boolean {
  return /[\u0980-\u09FF]/.test(text);
}

// Helper: draw text that may contain Bangla. If it does, render via canvas;
// otherwise use jsPDF's native text (sharper for Latin).
function drawText(
  doc: jsPDF,
  text: string,
  x: number,
  y: number,
  opts: {
    fontSize?: number;
    fontWeight?: string;
    color?: string;
    maxWidth?: number;
    align?: 'left' | 'right' | 'center';
  } = {},
): number /* returns height consumed */ {
  const {
    fontSize = 10,
    fontWeight = 'normal',
    color = '#27272a',
    maxWidth = 180,
    align = 'left',
  } = opts;

  if (!text) return 0;

  if (hasBangla(text)) {
    const img = renderBanglaToImage(text, fontSize, fontWeight === 'bold' ? '700' : '400', color, maxWidth * 2.83);
    const pdfW = img.width * 0.353; // px to mm approx
    const pdfH = img.height * 0.353;

    let drawX = x;
    if (align === 'right') drawX = x - pdfW;
    else if (align === 'center') drawX = x - pdfW / 2;

    doc.addImage(img.dataUrl, 'PNG', drawX, y - fontSize * 0.35, pdfW, pdfH);
    return pdfH;
  } else {
    doc.setFontSize(fontSize);
    doc.setFont('helvetica', fontWeight === 'bold' ? 'bold' : 'normal');
    // Parse hex color
    const r = parseInt(color.slice(1, 3), 16);
    const g = parseInt(color.slice(3, 5), 16);
    const b = parseInt(color.slice(5, 7), 16);
    doc.setTextColor(r, g, b);
    if (align === 'right') {
      doc.text(text, x, y, { align: 'right' });
    } else if (align === 'center') {
      doc.text(text, x, y, { align: 'center' });
    } else {
      doc.text(text, x, y);
    }
    return fontSize * 0.5;
  }
}

// Wrap long text into multiple lines so it never overflows the page width.
function wrapText(doc: jsPDF, text: string, maxWidth: number): string[] {
  if (!text) return [];
  const lines: string[] = [];
  const words = String(text).split(/\s+/);
  let current = '';
  for (const w of words) {
    const test = current ? `${current} ${w}` : w;
    if (doc.getTextWidth(test) <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = w;
    }
  }
  if (current) lines.push(current);
  return lines;
}

// Ensure there is enough vertical space remaining on the page; if not, add a new page.
function ensureSpace(
  doc: jsPDF,
  currentY: number,
  neededHeight: number,
  pageHeight: number,
  marginBottom: number,
): number {
  if (currentY + neededHeight > pageHeight - marginBottom) {
    doc.addPage();
    return 20;
  }
  return currentY;
}

export function downloadInvoice(order: InvoiceOrder) {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  const marginX = 14;
  const marginBottom = 50;
  const contentWidth = pageWidth - marginX * 2;

  // Colors
  const primaryColor: [number, number, number] = [245, 158, 11];
  const darkGray: [number, number, number] = [39, 39, 42];
  const medGray: [number, number, number] = [113, 113, 122];
  const lightGray: [number, number, number] = [244, 244, 245];

  // =====================================================================
  // HEADER — Dark banner with branding
  // =====================================================================
  doc.setFillColor(...darkGray);
  doc.rect(0, 0, pageWidth, 42, 'F');

  // Amber accent bar
  doc.setFillColor(...primaryColor);
  doc.rect(0, 42, pageWidth, 2, 'F');

  // Brand
  doc.setFontSize(28);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...primaryColor);
  doc.text('URBAN X', marginX, 22);

  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(180, 180, 180);
  doc.text('PREMIUM STREETWEAR', marginX, 30);
  doc.text('Gazipur, Bangladesh', marginX, 36);

  // INVOICE label
  doc.setFontSize(24);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(255, 255, 255);
  doc.text('INVOICE', pageWidth - marginX, 22, { align: 'right' });

  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(180, 180, 180);
  doc.text('TAX INVOICE / RECEIPT', pageWidth - marginX, 30, { align: 'right' });

  // =====================================================================
  // INVOICE METADATA (two-column)
  // =====================================================================
  const displayId = order.id || 'N/A';
  const displayDate = order.date
    || (order.created_at ? new Date(order.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }));
  const displayStatus = (order.status || 'Pending').toUpperCase();
  const paymentMethod = (order.payment_method || 'cod').toLowerCase();
  const paymentLabel =
    paymentMethod === 'bkash' ? 'bKash (Mobile Banking)' :
      paymentMethod === 'nagad' ? 'Nagad (Mobile Banking)' :
        'Cash on Delivery (COD)';
  const trackingNumber = order.trackingNumber || '';

  let currentY = 52;

  // ---- Left: Company Details ----
  doc.setTextColor(...darkGray);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text('FROM:', marginX, currentY);
  currentY += 6;

  doc.setFontSize(11);
  doc.text('UrbanX T-Shirts Corp.', marginX, currentY);
  currentY += 5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...medGray);
  doc.text('Chandana Crossroads, Gazipur', marginX, currentY);
  currentY += 4.5;
  doc.text('Gazipur 1702, Bangladesh', marginX, currentY);
  currentY += 4.5;
  doc.text('Email: urbanxshopbd@gmail.com', marginX, currentY);
  currentY += 4.5;
  doc.text('Phone: +880 1632-210790', marginX, currentY);
  currentY += 4.5;
  doc.text('WhatsApp: +880 1632-210790', marginX, currentY);

  // ---- Right: Invoice Details (in a bordered box) ----
  const boxX = pageWidth / 2 + 10;
  const boxW = pageWidth / 2 - marginX - 10;
  const boxY = 50;

  doc.setFillColor(250, 250, 250);
  doc.setDrawColor(228, 228, 231);
  doc.roundedRect(boxX, boxY, boxW, 52, 3, 3, 'FD');

  const labelX = boxX + 5;
  const valueX = boxX + boxW - 5;
  let metaY = boxY + 9;
  const metaLine = 8;

  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...medGray);
  doc.text('INVOICE NO:', labelX, metaY);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...darkGray);
  doc.setFontSize(9);
  doc.text(`#${String(displayId).slice(0, 18)}`, valueX, metaY, { align: 'right' });

  metaY += metaLine;
  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...medGray);
  doc.text('DATE:', labelX, metaY);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...darkGray);
  doc.setFontSize(9);
  doc.text(displayDate, valueX, metaY, { align: 'right' });

  metaY += metaLine;
  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...medGray);
  doc.text('STATUS:', labelX, metaY);
  doc.setTextColor(...primaryColor);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text(displayStatus, valueX, metaY, { align: 'right' });

  metaY += metaLine;
  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...medGray);
  doc.text('PAYMENT:', labelX, metaY);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...darkGray);
  doc.setFontSize(8.5);
  doc.text(paymentLabel, valueX, metaY, { align: 'right' });

  if (order.trx_id) {
    metaY += metaLine;
    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...medGray);
    doc.text('TRX ID:', labelX, metaY);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...darkGray);
    doc.setFontSize(9);
    doc.text(order.trx_id, valueX, metaY, { align: 'right' });
  }

  if (trackingNumber) {
    metaY += metaLine;
    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...medGray);
    doc.text('TRACKING:', labelX, metaY);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...darkGray);
    doc.setFontSize(8);
    doc.text(trackingNumber, valueX, metaY, { align: 'right' });
  }

  // =====================================================================
  // CUSTOMER / BILL TO SECTION
  // =====================================================================
  const cInfo = order.customer_info || order.shippingDetails || {};
  const customerName = cInfo.fullName || cInfo.full_name || 'Valued Customer';
  const customerPhone = cInfo.phoneNumber || cInfo.phone_number || cInfo.email || 'N/A';
  const customerAddressRaw = cInfo.address
    ? `${cInfo.address}${cInfo.city ? ', ' + cInfo.city : ''}`
    : 'N/A';
  const customerNote = order.customer_note || cInfo.customerNote || cInfo.customer_note || '';
  const deliveryArea = order.delivery_area || cInfo.deliveryArea || cInfo.delivery_area || '';
  const deliveryZoneLabel =
    deliveryArea === 'gazipur' ? 'Gazipur (Warehouse Zone)' :
      deliveryArea === 'dhaka' ? 'Dhaka City' :
        deliveryArea === 'country' ? 'Outside Dhaka / Nationwide' :
          (cInfo.city || '');

  currentY = 112;

  // Section header
  doc.setFillColor(...darkGray);
  doc.rect(marginX, currentY, contentWidth, 9, 'F');
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(255, 255, 255);
  doc.text('BILL TO / SHIP TO', marginX + 5, currentY + 6.5);

  // Bangla label
  const bnBillTo = renderBanglaToImage('বিল টু / শিপ টু', 8, '700', '#ffffff', 200);
  doc.addImage(bnBillTo.dataUrl, 'PNG', marginX + 55, currentY + 1.5, bnBillTo.width * 0.353, bnBillTo.height * 0.353);

  currentY += 15;

  // Customer name (may be Bangla)
  const nameH = drawText(doc, customerName, marginX, currentY, { fontSize: 12, fontWeight: 'bold', color: '#27272a' });
  currentY += Math.max(nameH, 6) + 2;

  // Phone
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...medGray);
  doc.text(`Phone: ${customerPhone}`, marginX, currentY);
  currentY += 5;

  // Delivery Zone
  if (deliveryZoneLabel) {
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...medGray);
    doc.text(`Delivery Zone: ${deliveryZoneLabel}`, marginX, currentY);
    currentY += 5;
  }

  // Address (may be Bangla)
  if (customerAddressRaw && customerAddressRaw !== 'N/A') {
    if (hasBangla(customerAddressRaw)) {
      const addrH = drawText(doc, `Address: ${customerAddressRaw}`, marginX, currentY, { fontSize: 9, color: '#71717a', maxWidth: contentWidth });
      currentY += Math.max(addrH, 5) + 1;
    } else {
      const addressLines = wrapText(doc, `Address: ${customerAddressRaw}`, contentWidth);
      doc.setFontSize(9);
      doc.setTextColor(...medGray);
      for (const line of addressLines) {
        currentY = ensureSpace(doc, currentY, 5, pageHeight, marginBottom);
        doc.text(line, marginX, currentY);
        currentY += 5;
      }
    }
  }

  // Customer Note (may be Bangla)
  if (customerNote) {
    currentY += 1;
    if (hasBangla(customerNote)) {
      // Render label in English then note in Bangla
      doc.setFontSize(8);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...medGray);
      doc.text('Customer Note:', marginX, currentY);
      currentY += 5;
      const noteH = drawText(doc, customerNote, marginX, currentY, { fontSize: 9, color: '#71717a', maxWidth: contentWidth });
      currentY += Math.max(noteH, 5) + 1;
    } else {
      doc.setFontSize(8);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...medGray);
      doc.text('Customer Note:', marginX, currentY);
      currentY += 5;
      const noteLines = wrapText(doc, customerNote, contentWidth);
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(9);
      for (const line of noteLines) {
        currentY = ensureSpace(doc, currentY, 5, pageHeight, marginBottom);
        doc.text(line, marginX, currentY);
        currentY += 5;
      }
    }
  }

  currentY += 6;

  // =====================================================================
  // ITEMS TABLE
  // =====================================================================
  const tableColumn = ['#', 'Item Description', 'Color', 'Size', 'Qty', 'Unit Price', 'Total'];
  const tableRows: any[] = [];
  let calcSubtotal = 0;

  if (order.items && Array.isArray(order.items)) {
    order.items.forEach((item, idx) => {
      const price = item.price || item.product?.price || 0;
      const qty = item.quantity || 1;
      const total = price * qty;
      calcSubtotal += total;

      const itemName = item.name || item.product?.name || 'Urban X Apparel';
      const itemSize = item.size || item.selectedSize || '-';
      const itemColor = item.color || item.selectedColor || '-';

      tableRows.push([
        (idx + 1).toString(),
        itemName,
        itemColor,
        itemSize,
        qty.toString(),
        `${price.toFixed(0)}`,
        `${total.toFixed(0)}`,
      ]);
    });
  }

  currentY = ensureSpace(doc, currentY, 40, pageHeight, marginBottom);

  autoTable(doc, {
    startY: currentY,
    head: [tableColumn],
    body: tableRows,
    theme: 'grid',
    headStyles: {
      fillColor: darkGray,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      halign: 'center',
      fontSize: 8,
      cellPadding: 4,
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 10 },
      1: { halign: 'left', cellWidth: 'auto' },
      2: { halign: 'center', cellWidth: 22 },
      3: { halign: 'center', cellWidth: 16 },
      4: { halign: 'center', cellWidth: 14 },
      5: { halign: 'right', cellWidth: 26 },
      6: { halign: 'right', cellWidth: 26, fontStyle: 'bold' },
    },
    styles: {
      fontSize: 8.5,
      cellPadding: 3.5,
      textColor: darkGray,
      overflow: 'linebreak',
      lineColor: [228, 228, 231],
    },
    alternateRowStyles: {
      fillColor: [250, 250, 250],
    },
    margin: { left: marginX, right: marginX },
  });

  // @ts-ignore
  currentY = (doc as any).lastAutoTable.finalY + 8;

  // =====================================================================
  // TOTALS SECTION — Professional right-aligned box
  // =====================================================================
  const subtotal = Number(order.subtotal ?? (cInfo.subtotal ?? calcSubtotal));
  const discount = Number(order.discount ?? (cInfo.discount ?? 0));
  const shipping = Number(order.shipping ?? (order.shippingCost ?? (cInfo.shippingCost ?? 0)));
  const grandTotal = Number(order.total ?? (order.total_price ?? (subtotal - discount + shipping)));

  const totalBoxWidth = 90;
  const totBoxX = pageWidth - marginX - totalBoxWidth;
  const lineHeight = 7.5;

  const totalsNeeded = 6 * lineHeight + 20;
  currentY = ensureSpace(doc, currentY, totalsNeeded, pageHeight, marginBottom);

  // Background box for totals
  const totalsBoxH = (discount > 0 ? 5 : 4) * lineHeight + 14;
  doc.setFillColor(250, 250, 250);
  doc.setDrawColor(228, 228, 231);
  doc.roundedRect(totBoxX - 4, currentY - 4, totalBoxWidth + 8, totalsBoxH, 2, 2, 'FD');

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...medGray);

  doc.text('Subtotal:', totBoxX, currentY);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...darkGray);
  doc.text(`BDT ${subtotal.toFixed(0)}`, pageWidth - marginX, currentY, { align: 'right' });

  if (discount > 0) {
    currentY += lineHeight;
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...medGray);
    doc.text('Discount:', totBoxX, currentY);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(220, 38, 38);
    doc.text(`- BDT ${discount.toFixed(0)}`, pageWidth - marginX, currentY, { align: 'right' });
  }

  currentY += lineHeight;
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...medGray);
  doc.text('Shipping:', totBoxX, currentY);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...darkGray);
  doc.text(shipping === 0 ? 'FREE' : `BDT ${shipping.toFixed(0)}`, pageWidth - marginX, currentY, { align: 'right' });

  // Divider
  currentY += 5;
  doc.setDrawColor(...primaryColor);
  doc.setLineWidth(0.5);
  doc.line(totBoxX, currentY, pageWidth - marginX, currentY);

  currentY += lineHeight;
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...darkGray);
  doc.text('GRAND TOTAL:', totBoxX, currentY);
  doc.setTextColor(...primaryColor);
  doc.text(`BDT ${grandTotal.toFixed(0)}`, pageWidth - marginX, currentY, { align: 'right' });

  // Bangla total
  currentY += 6;
  const bnTotal = renderBanglaToImage(`সর্বমোট: ৳${grandTotal.toFixed(0)} টাকা`, 10, '700', '#f59e0b', 300);
  doc.addImage(bnTotal.dataUrl, 'PNG', totBoxX, currentY - 3, bnTotal.width * 0.353, bnTotal.height * 0.353);

  // =====================================================================
  // BANGLA NOTE — delivery and exchange policy
  // =====================================================================
  currentY += 14;
  currentY = ensureSpace(doc, currentY, 30, pageHeight, marginBottom);

  // Amber accent box
  doc.setFillColor(255, 251, 235);
  doc.setDrawColor(253, 230, 138);
  doc.roundedRect(marginX, currentY, contentWidth, 28, 2, 2, 'FD');

  const bnNote1 = renderBanglaToImage('📋 গুরুত্বপূর্ণ তথ্য:', 9, '700', '#92400e', 500);
  doc.addImage(bnNote1.dataUrl, 'PNG', marginX + 4, currentY + 3, bnNote1.width * 0.353, bnNote1.height * 0.353);

  const bnNote2 = renderBanglaToImage('• ডেলিভারি পাওয়ার ২ দিনের মধ্যে এক্সচেঞ্জ সম্ভব (অবশ্যই অব্যবহৃত এবং মূল ট্যাগসহ)', 8, '400', '#78350f', 500);
  doc.addImage(bnNote2.dataUrl, 'PNG', marginX + 4, currentY + 10, bnNote2.width * 0.353, bnNote2.height * 0.353);

  const bnNote3 = renderBanglaToImage('• যেকোনো সমস্যায় কল করুন: +880 1632-210790 অথবা ইমেইল: urbanxshopbd@gmail.com', 8, '400', '#78350f', 500);
  doc.addImage(bnNote3.dataUrl, 'PNG', marginX + 4, currentY + 18, bnNote3.width * 0.353, bnNote3.height * 0.353);

  // =====================================================================
  // FOOTER (on every page)
  // =====================================================================
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    const footerY = pageHeight - 35;

    // Separator
    doc.setDrawColor(228, 228, 231);
    doc.setLineWidth(0.3);
    doc.line(marginX, footerY, pageWidth - marginX, footerY);

    // Terms (English)
    doc.setTextColor(160, 160, 160);
    doc.setFontSize(7);
    doc.setFont('helvetica', 'bold');
    doc.text('TERMS & CONDITIONS', marginX, footerY + 5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.text('1. Exchange is accepted within 3 days of delivery with original tags. No returns or refunds.', marginX, footerY + 9.5);
    doc.text('2. Keep this invoice for any warranty, exchange, or support requests.', marginX, footerY + 13.5);
    doc.text('3. Contact: urbanxshopbd@gmail.com | +880 1632-210790 | WhatsApp: +880 1632-210790', marginX, footerY + 17.5);

    // Bangla thank-you
    const bnThx = renderBanglaToImage('Urban X বেছে নেওয়ার জন্য ধন্যবাদ! 🖤', 10, '700', '#f59e0b', 400);
    doc.addImage(bnThx.dataUrl, 'PNG', pageWidth / 2 - (bnThx.width * 0.353) / 2, footerY + 21, bnThx.width * 0.353, bnThx.height * 0.353);

    // Page number
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(180, 180, 180);
    doc.text(`Page ${i} of ${totalPages}`, pageWidth - marginX, footerY + 30, { align: 'right' });
  }

  // =====================================================================
  // SAVE
  // =====================================================================
  const safeId = String(displayId).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 16);
  doc.save(`UrbanX_Invoice_${safeId || 'order'}.pdf`);
}
