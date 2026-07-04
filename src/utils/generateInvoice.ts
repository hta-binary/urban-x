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
}

export function downloadInvoice(order: InvoiceOrder) {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // Colors
  const primaryColor: [number, number, number] = [245, 158, 11]; // Amber 500
  const darkGray: [number, number, number] = [39, 39, 42]; // Zinc 800
  const lightGray: [number, number, number] = [244, 244, 245]; // Zinc 100

  // -------------------------------------------------------------
  // HEADER SECTION (Colored Background)
  // -------------------------------------------------------------
  doc.setFillColor(...darkGray);
  doc.rect(0, 0, pageWidth, 40, 'F');

  // Company Logo / Name
  doc.setFontSize(28);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...primaryColor);
  doc.text('URBAN X', 14, 25);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(200, 200, 200);
  doc.text('Premium Streetwear Drops', 14, 32);

  // Invoice Text
  doc.setFontSize(24);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(255, 255, 255);
  doc.text('INVOICE', pageWidth - 14, 25, { align: 'right' });

  // -------------------------------------------------------------
  // COMPANY DETAILS & INVOICE METADATA
  // -------------------------------------------------------------
  const displayId = order.id || 'N/A';
  const displayDate = order.date || (order.created_at ? new Date(order.created_at).toLocaleDateString() : new Date().toLocaleDateString());
  const displayStatus = order.status || 'Pending';

  doc.setTextColor(...darkGray);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');

  // Left: Company Info
  let currentY = 55;
  doc.text('UrbanX T-Shirts Corp.', 14, currentY);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text('Chandana, Crossroads, Gazipur', 14, currentY + 5);
  doc.text('Gazipur 1702, Bangladesh', 14, currentY + 10);
  doc.text('Email: support@urbanx.com.bd', 14, currentY + 15);
  doc.text('Phone: +880 1712 345 678', 14, currentY + 20);

  // Right: Invoice Metadata
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('Invoice No:', pageWidth - 60, currentY);
  doc.setFont('helvetica', 'normal');
  doc.text(`#${displayId}`, pageWidth - 14, currentY, { align: 'right' });

  doc.setFont('helvetica', 'bold');
  doc.text('Invoice Date:', pageWidth - 60, currentY + 7);
  doc.setFont('helvetica', 'normal');
  doc.text(displayDate, pageWidth - 14, currentY + 7, { align: 'right' });

  doc.setFont('helvetica', 'bold');
  doc.text('Order Status:', pageWidth - 60, currentY + 14);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...primaryColor);
  doc.text(displayStatus.toUpperCase(), pageWidth - 14, currentY + 14, { align: 'right' });
  doc.setTextColor(...darkGray);

  doc.setFont('helvetica', 'bold');
  doc.text('Payment Method:', pageWidth - 60, currentY + 21);
  doc.setFont('helvetica', 'normal');
  doc.text('Cash on Delivery (COD)', pageWidth - 14, currentY + 21, { align: 'right' });

  // -------------------------------------------------------------
  // CUSTOMER DETAILS
  // -------------------------------------------------------------
  const cInfo = order.customer_info || order.shippingDetails || {};
  const customerName = cInfo.fullName || 'Valued Customer';
  const customerPhone = cInfo.phoneNumber || cInfo.email || 'N/A';
  const customerAddress = cInfo.address ? `${cInfo.address}, ${cInfo.city || ''}` : 'N/A';
  const customerNote = cInfo.customerNote || 'None';

  currentY = 90;
  doc.setFillColor(...lightGray);
  doc.rect(14, currentY, pageWidth - 28, 8, 'F');

  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text('BILL TO / SHIP TO', 18, currentY + 5.5);

  currentY += 15;
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text(customerName, 14, currentY);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(`Phone: ${customerPhone}`, 14, currentY + 5);
  doc.text(`Address: ${customerAddress}`, 14, currentY + 10);
  if (customerNote !== 'None') {
    doc.setFont('helvetica', 'italic');
    doc.text(`Note: ${customerNote}`, 14, currentY + 15);
  }

  // -------------------------------------------------------------
  // ITEMS TABLE
  // -------------------------------------------------------------
  currentY += 25;

  const tableColumn = ["Item Description", "Size", "Quantity", "Unit Price", "Total Amount"];
  const tableRows: any[] = [];
  let calcSubtotal = 0;

  if (order.items && Array.isArray(order.items)) {
    order.items.forEach(item => {
      const price = item.price || item.product?.price || 0;
      const qty = item.quantity || 1;
      const total = price * qty;
      calcSubtotal += total;

      const itemName = item.name || item.product?.name || 'Urban X Apparel';
      const itemSize = item.size || item.selectedSize || 'N/A';

      tableRows.push([
        itemName,
        itemSize,
        qty.toString(),
        `BDT ${price.toFixed(0)}`,
        `BDT ${total.toFixed(0)}`
      ]);
    });
  }

  autoTable(doc, {
    startY: currentY,
    head: [tableColumn],
    body: tableRows,
    theme: 'grid',
    headStyles: {
      fillColor: primaryColor,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      halign: 'center'
    },
    columnStyles: {
      0: { halign: 'left' },
      1: { halign: 'center' },
      2: { halign: 'center' },
      3: { halign: 'right' },
      4: { halign: 'right', fontStyle: 'bold' }
    },
    styles: {
      fontSize: 9,
      cellPadding: 5,
      textColor: darkGray
    },
    alternateRowStyles: {
      fillColor: [250, 250, 250]
    }
  });

  // -------------------------------------------------------------
  // TOTALS SECTION
  // -------------------------------------------------------------
  const finalY = (doc as any).lastAutoTable ? (doc as any).lastAutoTable.finalY + 10 : currentY + 40;

  const subtotal = order.subtotal ?? (cInfo.subtotal ?? calcSubtotal);
  const discount = order.discount ?? (cInfo.discount ?? 0);
  const shipping = order.shipping ?? (order.shippingCost ?? (cInfo.shippingCost ?? 0));
  const grandTotal = order.total ?? (order.total_price ?? (subtotal - discount + shipping));

  const totalBoxWidth = 80;
  const totalBoxX = pageWidth - 14 - totalBoxWidth;

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');

  let lineY = finalY;

  doc.text('Subtotal:', totalBoxX, lineY);
  doc.text(`BDT ${subtotal.toFixed(0)}`, pageWidth - 14, lineY, { align: 'right' });

  if (discount > 0) {
    lineY += 8;
    doc.text('Bundle Discount:', totalBoxX, lineY);
    doc.setTextColor(220, 38, 38); // Red
    doc.text(`- BDT ${discount.toFixed(0)}`, pageWidth - 14, lineY, { align: 'right' });
    doc.setTextColor(...darkGray);
  }

  lineY += 8;
  doc.text('Shipping Charge:', totalBoxX, lineY);
  doc.text(`BDT ${shipping.toFixed(0)}`, pageWidth - 14, lineY, { align: 'right' });

  // Grand Total Line
  lineY += 6;
  doc.setDrawColor(200);
  doc.line(totalBoxX, lineY, pageWidth - 14, lineY);

  lineY += 8;
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('GRAND TOTAL:', totalBoxX, lineY);

  doc.setTextColor(...primaryColor);
  doc.text(`BDT ${grandTotal.toFixed(0)}`, pageWidth - 14, lineY, { align: 'right' });

  // -------------------------------------------------------------
  // FOOTER & TERMS
  // -------------------------------------------------------------
  const footerY = pageHeight - 35;

  doc.setDrawColor(220);
  doc.line(14, footerY, pageWidth - 14, footerY);

  doc.setTextColor(120);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.text('TERMS & CONDITIONS', 14, footerY + 8);

  doc.setFont('helvetica', 'normal');
  doc.text('1. Returns and exchanges are accepted within 7 days of delivery with original tags attached.', 14, footerY + 13);
  doc.text('2. Please keep this invoice for any warranty or exchange requests.', 14, footerY + 18);
  doc.text('3. For any inquiries, please contact our support at WhatsApp: 01632-210790.', 14, footerY + 23);

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(10);
  doc.setTextColor(...primaryColor);
  doc.text('Thank you for choosing Urban X!', pageWidth / 2, footerY + 28, { align: 'center' });

  // Save PDF
  doc.save(`UrbanX_Invoice_${displayId}.pdf`);
}
