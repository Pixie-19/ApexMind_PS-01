import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import LZ from 'lz-string';
import { Invoice } from '../types/invoice';

/**
 * Export invoice to PDF
 */
export async function exportInvoiceToPDF(invoiceElement: HTMLElement, invoiceId: string): Promise<void> {
  try {
    // Capture the invoice as canvas
    const canvas = await html2canvas(invoiceElement, {
      scale: 2,
      logging: false,
      useCORS: true,
      allowTaint: true,
      backgroundColor: '#ffffff',
    });

    // Create PDF
    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();

    // Calculate dimensions to fit page
    const imgWidth = pageWidth - 20;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;

    let heightLeft = imgHeight;
    let position = 10;

    // Add image to PDF (handle multi-page if needed)
    pdf.addImage(imgData, 'PNG', 10, position, imgWidth, imgHeight);
    heightLeft -= pageHeight - 20;

    while (heightLeft >= 0) {
      position = heightLeft - imgHeight + 10;
      pdf.addPage();
      pdf.addImage(imgData, 'PNG', 10, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;
    }

    // Download PDF
    pdf.save(`${invoiceId}.pdf`);
  } catch (error) {
    console.error('PDF export error:', error);
    throw new Error('Failed to export invoice as PDF');
  }
}

/**
 * Generate shareable URL with compressed invoice data
 * URL format: https://domain.com/#/invoice/BASE64_COMPRESSED_DATA
 */
export function generateShareableLink(invoice: Invoice): string {
  try {
    const jsonString = JSON.stringify(invoice);
    const compressed = LZ.compressToBase64(jsonString);
    const baseUrl = window.location.origin + window.location.pathname;
    return `${baseUrl}#/invoice/${compressed}`;
  } catch (error) {
    console.error('Link generation error:', error);
    return '';
  }
}

/**
 * Decompress and parse shareable link
 */
export function parseShareableLink(hash: string): Invoice | null {
  try {
    // Remove leading #/invoice/
    const compressedData = hash.replace('#/invoice/', '');
    const jsonString = LZ.decompressFromBase64(compressedData);
    if (!jsonString) return null;
    return JSON.parse(jsonString);
  } catch (error) {
    console.error('Link parsing error:', error);
    return null;
  }
}

/**
 * Copy text to clipboard
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    // Fallback for older browsers
    const textArea = document.createElement('textarea');
    textArea.value = text;
    document.body.appendChild(textArea);
    textArea.select();
    const success = document.execCommand('copy');
    document.body.removeChild(textArea);
    return success;
  } catch (error) {
    console.error('Copy to clipboard error:', error);
    return false;
  }
}

/**
 * Generate CSV from invoice for easy data migration
 */
export function generateInvoiceCSV(invoice: Invoice): string {
  let csv = 'Invoice Report\n';
  csv += `Invoice ID,${invoice.invoice_id}\n`;
  csv += `Date,${invoice.date}\n`;
  csv += `Due Date,${invoice.due_date}\n`;
  csv += `From,${invoice.seller?.name || ''}\n`;
  csv += `To,${invoice.buyer?.name || ''}\n\n`;

  csv += 'Line Items\n';
  csv += 'S.No,Description,HSN/SAC,Qty,Unit,Unit Price,Amount,Discount %,Taxable,GST %,GST Amount,Total\n';

  invoice.items.forEach((item, index) => {
    csv += `${index + 1},${item.description},"${item.hsn_code || ''}",${item.qty},${item.unit},${item.unit_price},${item.subtotal},${item.discount_percent},${item.taxable_amount},${item.gst_percent},${item.gst_amount},${item.total}\n`;
  });

  csv += '\nSummary\n';
  csv += `Subtotal,${invoice.summary.subtotal}\n`;
  csv += `Total Discount,${invoice.summary.total_discount}\n`;
  csv += `Total Taxable,${invoice.summary.total_taxable}\n`;
  csv += `Total GST,${invoice.summary.total_gst}\n`;
  csv += `Grand Total,${invoice.summary.grand_total}\n`;

  return csv;
}

/**
 * Download CSV file
 */
export function downloadCSV(csv: string, filename: string): void {
  const link = document.createElement('a');
  link.href = `data:text/csv;charset=utf-8,${encodeURIComponent(csv)}`;
  link.download = filename;
  link.click();
}
