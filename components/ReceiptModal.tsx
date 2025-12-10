import React from 'react';
import { Printer, X, Download } from 'lucide-react';
import { Sale, StoreConfig } from '../types';
import { jsPDF } from 'jspdf';

interface ReceiptModalProps {
  sale: Sale;
  config: StoreConfig;
  onClose: () => void;
}

const ReceiptModal: React.FC<ReceiptModalProps> = ({ sale, config, onClose }) => {

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPDF = () => {
    try {
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: [80, 200] // Thermal paper size approx
      });

      const pageWidth = doc.internal.pageSize.getWidth();
      let yPos = 10;
      const leftMargin = 5;
      const contentWidth = pageWidth - (leftMargin * 2);

      // Helpers
      const centerText = (text: string, y: number, fontSize: number = 10, fontStyle: string = 'normal') => {
        doc.setFontSize(fontSize);
        doc.setFont('helvetica', fontStyle);
        const textWidth = doc.getTextWidth(text);
        const x = (pageWidth - textWidth) / 2;
        doc.text(text, x, y);
      };

      const drawLine = (y: number) => {
        doc.setDrawColor(200, 200, 200);
        (doc as any).setLineDash([1, 1], 0);
        doc.line(leftMargin, y, pageWidth - leftMargin, y);
        (doc as any).setLineDash([], 0); // Reset
      };

      // Header with Logo
      if (config.logoUrl) {
        try {
          const logoWidth = 25;
          const logoHeight = 25; 
          const x = (pageWidth - logoWidth) / 2;
          doc.addImage(config.logoUrl, 'PNG', x, yPos, logoWidth, logoHeight);
          yPos += logoHeight + 2;
        } catch (e) {
          console.warn("Error adding logo to PDF. Skipping.", e);
        }
      }

      centerText(config.name, yPos, 14, 'bold');
      yPos += 6;
      centerText(config.address.substring(0, 30), yPos, 8); 
      yPos += 5;
      centerText(`Tel: ${config.phone}`, yPos, 8);
      yPos += 8;

      // Info
      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      doc.text(`Fecha: ${sale.date}`, leftMargin, yPos);
      yPos += 5;
      doc.text(`Folio: ${sale.id}`, leftMargin, yPos);
      yPos += 5;
      doc.text(`Cajero: ${sale.cashierName}`, leftMargin, yPos);
      yPos += 5;
      if (sale.customerName) {
        doc.text(`Cliente: ${sale.customerName.substring(0, 20)}`, leftMargin, yPos);
        yPos += 7;
      } else {
        yPos += 2;
      }

      drawLine(yPos);
      yPos += 5;

      // Table Headers
      doc.setFont('helvetica', 'bold');
      doc.text('Cant', leftMargin, yPos);
      doc.text('Desc', leftMargin + 10, yPos);
      doc.text('Importe', pageWidth - leftMargin, yPos, { align: 'right' });
      yPos += 5;

      // Items
      doc.setFont('helvetica', 'normal');
      sale.items.forEach(item => {
        const name = item.name.substring(0, 18); // Truncate name
        const total = (item.appliedPrice * item.quantity).toFixed(2);
        
        doc.text(item.quantity.toString(), leftMargin, yPos);
        doc.text(name, leftMargin + 10, yPos);
        doc.text(`${config.currencySymbol}${total}`, pageWidth - leftMargin, yPos, { align: 'right' });
        yPos += 5;

        if (item.appliedPrice < item.price1) {
          doc.setFontSize(7);
          doc.setTextColor(100, 100, 100);
          doc.text(`(Mayoreo: ${config.currencySymbol}${item.appliedPrice})`, leftMargin + 10, yPos);
          doc.setTextColor(0, 0, 0);
          doc.setFontSize(8);
          yPos += 4;
        }
      });

      yPos += 2;
      drawLine(yPos);
      yPos += 7;

      // Totals
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.text('TOTAL', leftMargin, yPos);
      doc.text(`${config.currencySymbol}${sale.total.toFixed(2)}`, pageWidth - leftMargin, yPos, { align: 'right' });
      yPos += 6;

      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      doc.text(`Pago: ${sale.paymentMethod}`, leftMargin, yPos);
      
      // Footer
      yPos += 15;
      centerText('¡Gracias por su compra!', yPos, 9, 'italic');
      
      // Save
      doc.save(`Ticket_${sale.id}.pdf`);
    } catch (error) {
      console.error("PDF Generation failed:", error);
      alert("No se pudo generar el PDF. Verifica la consola para más detalles.");
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-[70] flex items-center justify-center p-4 print:p-0 print:bg-white print:static">
      <div className="bg-white rounded-lg shadow-2xl w-full max-w-sm overflow-hidden flex flex-col max-h-[90vh] print:shadow-none print:w-full print:max-w-none print:max-h-none">
        
        {/* Header (Hidden in Print) */}
        <div className="p-4 border-b flex justify-between items-center bg-gray-50 print:hidden">
          <h3 className="font-semibold text-gray-800">Ticket de Venta</h3>
          <div className="flex gap-2">
            <button 
              onClick={handleDownloadPDF} 
              className="p-2 bg-purple-600 text-white rounded hover:bg-purple-700 flex items-center gap-2 px-3 transition-colors"
              title="Descargar PDF"
            >
              <Download className="w-4 h-4" />
              <span className="text-xs font-bold">PDF</span>
            </button>
            <button 
              onClick={handlePrint} 
              className="p-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
              title="Imprimir"
            >
              <Printer className="w-5 h-5" />
            </button>
            <button onClick={onClose} className="p-2 text-gray-500 hover:bg-gray-200 rounded transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Ticket Content Visual Preview */}
        <div className="overflow-y-auto p-6 print:overflow-visible print:p-0" id="receipt-area">
          <style>
            {`
              @media print {
                body * {
                  visibility: hidden;
                }
                #receipt-area, #receipt-area * {
                  visibility: visible;
                }
                #receipt-area {
                  position: absolute;
                  left: 0;
                  top: 0;
                  width: 100%;
                  margin: 0;
                  padding: 10px;
                }
                @page {
                  size: 80mm auto; /* Standard thermal paper width */
                  margin: 0;
                }
              }
            `}
          </style>

          <div className="text-center mb-6">
            {config.logoUrl && (
              <img 
                src={config.logoUrl} 
                alt="Logo" 
                className="w-16 h-16 object-contain mx-auto mb-2" 
                onError={(e) => (e.target as HTMLImageElement).style.display = 'none'}
              />
            )}
            <h2 className="text-xl font-bold uppercase">{config.name}</h2>
            <p className="text-sm text-gray-600">{config.address}</p>
            <p className="text-sm text-gray-600">Tel: {config.phone}</p>
          </div>

          <div className="mb-4 text-sm text-gray-600">
            <div className="flex justify-between">
              <span>Fecha:</span>
              <span>{sale.date}</span>
            </div>
            <div className="flex justify-between">
              <span>Folio:</span>
              <span>{sale.id}</span>
            </div>
            <div className="flex justify-between">
              <span>Cajero:</span>
              <span>{sale.cashierName}</span>
            </div>
            {sale.customerName && (
               <div className="flex justify-between border-t border-gray-100 pt-1 mt-1">
                <span>Cliente:</span>
                <span className="font-medium text-gray-800">{sale.customerName}</span>
              </div>
            )}
          </div>

          <div className="border-t border-b border-dashed border-gray-300 py-2 mb-4">
            <table className="w-full text-sm text-left">
              <thead>
                <tr>
                  <th className="py-1">Cant.</th>
                  <th className="py-1">Desc.</th>
                  <th className="py-1 text-right">Importe</th>
                </tr>
              </thead>
              <tbody>
                {sale.items.map((item, idx) => (
                  <tr key={idx}>
                    <td className="py-1 align-top">{item.quantity}</td>
                    <td className="py-1 align-top">
                      {item.name}
                      {item.appliedPrice < item.price1 && (
                        <div className="text-xs text-gray-500 italic">Mayoreo: {config.currencySymbol}{item.appliedPrice.toFixed(2)}</div>
                      )}
                    </td>
                    <td className="py-1 align-top text-right">
                      {config.currencySymbol}{(item.appliedPrice * item.quantity).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-1 text-right text-sm">
            <div className="flex justify-between font-bold text-lg">
              <span>TOTAL</span>
              <span>{config.currencySymbol}{sale.total.toFixed(2)}</span>
            </div>
            <div className="text-xs text-gray-500">
              Método de Pago: {sale.paymentMethod}
            </div>
          </div>

          <div className="mt-8 text-center text-xs text-gray-500">
            <p>¡Gracias por su compra!</p>
            <p>Este documento es un comprobante simplificado.</p>
          </div>
          
          <div className="mt-6 border-t border-gray-200 pt-2 text-center">
             <div className="inline-block bg-gray-100 p-2 rounded">
                <span className="font-mono tracking-widest text-xs">||| | |||| | || ||||</span>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReceiptModal;