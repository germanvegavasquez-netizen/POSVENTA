import React, { useState, useMemo, useEffect } from 'react';
import { CashSession, StoreConfig, User, Sale } from '../types';
import { Wallet, Lock, Unlock, DollarSign, CreditCard, FileText, Clock, Sun, Moon, Sunset, Printer, AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';
import { jsPDF } from 'jspdf';

interface CashControlProps {
  currentUser: User;
  currentSession: CashSession | null;
  onOpenSession: (amount: number, shift: 'Mañana' | 'Tarde' | 'Noche') => void;
  onCloseSession: (finalAmount: number, notes: string) => void;
  todaysSales: Sale[];
  config: StoreConfig;
}

const CashControl: React.FC<CashControlProps> = ({ 
  currentUser, 
  currentSession, 
  onOpenSession, 
  onCloseSession,
  todaysSales,
  config
}) => {
  // Estado para el monto inicial (solo apertura)
  const [openingAmount, setOpeningAmount] = useState<string>('');
  
  // Estado para el arqueo (cierre): Diccionario { "Efectivo": "100", "Tarjeta": "500" }
  const [countedAmounts, setCountedAmounts] = useState<Record<string, string>>({});
  
  const [notes, setNotes] = useState('');
  const [shift, setShift] = useState<'Mañana' | 'Tarde' | 'Noche'>('Mañana');

  // Resetear formularios cuando cambia la sesión
  useEffect(() => {
    setOpeningAmount('');
    setCountedAmounts({});
    setNotes('');
  }, [currentSession?.status, currentSession?.id]);
  
  // 1. Calcular ventas de la sesión actual
  const salesByMethod = useMemo(() => {
    if (!todaysSales || !currentSession || currentSession.status === 'CLOSED') return {};
    
    return todaysSales
      .filter(s => s.status !== 'REFUNDED' && s.sessionId === currentSession.id)
      .reduce((acc, sale) => {
        const method = sale.paymentMethod || 'Otros';
        acc[method] = (acc[method] || 0) + sale.total;
        return acc;
      }, {} as Record<string, number>);
  }, [todaysSales, currentSession]);

  // 2. Calcular totales esperados
  const totalCashSales = salesByMethod['Efectivo'] || 0;
  const expectedCash = (currentSession?.initialAmount || 0) + totalCashSales;
  const totalSalesGlobal = Object.values(salesByMethod).reduce((a, b) => a + b, 0);

  // Obtener lista de métodos activos en esta sesión (siempre incluir Efectivo)
  const activeMethods = useMemo(() => {
    const methods = new Set<string>(['Efectivo']); // Siempre validar efectivo
    Object.keys(salesByMethod).forEach(m => methods.add(m));
    return Array.from(methods);
  }, [salesByMethod]);

  const handleOpen = (e: React.FormEvent) => {
    e.preventDefault();
    if (!openingAmount) return;
    const val = parseFloat(openingAmount);
    if(isNaN(val)) {
      alert("Por favor ingrese un monto válido");
      return;
    }
    onOpenSession(val, shift);
    setOpeningAmount('');
  };

  const handleCountChange = (method: string, value: string) => {
    setCountedAmounts(prev => ({ ...prev, [method]: value }));
  };

  const handleCloseClick = () => {
    // 1. Validar que se hayan ingresado todos los campos
    for (const method of activeMethods) {
      if (!countedAmounts[method] || countedAmounts[method] === '') {
        alert(`⚠️ Falta ingresar el monto para: ${method}`);
        return;
      }
    }

    // 2. Validación Estricta de Montos
    let hasError = false;
    let errorMsg = "❌ NO SE PUEDE CERRAR CAJA:\n\n";

    for (const method of activeMethods) {
      const userAmount = parseFloat(countedAmounts[method]);
      
      // Calcular lo que el sistema espera
      let systemAmount = 0;
      if (method === 'Efectivo') {
         systemAmount = expectedCash; // Fondo inicial + Ventas efectivo
      } else {
         systemAmount = salesByMethod[method] || 0;
      }

      // Validar diferencia (tolerancia de 0.01 por redondeo)
      const diff = Math.abs(systemAmount - userAmount);
      
      if (diff > 0.01) {
        hasError = true;
        errorMsg += `• ${method}: Diferencia de ${config.currencySymbol}${diff.toFixed(2)}\n`;
        errorMsg += `   (Esperado: ${systemAmount.toFixed(2)} | Ingresado: ${userAmount.toFixed(2)})\n\n`;
      }
    }

    if (hasError) {
      errorMsg += "Por favor verifique el dinero y los comprobantes nuevamente.";
      alert(errorMsg);
      return; // DETENER CIERRE
    }

    // 3. Si todo coincide, proceder al cierre
    const finalCashReal = parseFloat(countedAmounts['Efectivo']);
    
    const reportSnapshot = {
      finalReal: finalCashReal,
      notes,
      session: currentSession ? { ...currentSession } : null,
      salesSnapshot: { ...salesByMethod },
      totalSales: totalSalesGlobal,
      expected: expectedCash,
      cashSales: totalCashSales,
      date: new Date().toLocaleString(),
      cashier: currentUser.fullName
    };

    try {
      onCloseSession(finalCashReal, notes);
      
      setCountedAmounts({});
      setNotes('');
      
      alert("✅ Caja cerrada exitosamente (Cuadre perfecto). Generando reporte...");

      setTimeout(() => {
        try {
          if (reportSnapshot.session) {
            generateReportPDF(reportSnapshot);
          }
        } catch (pdfError) {
          console.error("Error al generar PDF:", pdfError);
        }
      }, 500);

    } catch (error) {
      console.error("Error crítico al cerrar caja:", error);
      alert("❌ Ocurrió un error al intentar cerrar la caja.");
    }
  };

  const generateReportPDF = (data: any) => {
    const { 
      finalReal, 
      notes, 
      session, 
      salesSnapshot, 
      totalSales, 
      expected, 
      cashSales,
      date,
      cashier
    } = data;

    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: [80, 290]
    });
    
    let y = 10;
    const pageWidth = 80;
    const margin = 5;
    
    const centerText = (text: string, yPos: number, size: number = 10, weight: string = 'normal') => {
      doc.setFontSize(size);
      doc.setFont('helvetica', weight);
      const textWidth = doc.getTextWidth(text);
      doc.text(text, (pageWidth - textWidth) / 2, yPos);
    };

    const rightText = (text: string, yPos: number) => {
       const textWidth = doc.getTextWidth(text);
       doc.text(text, pageWidth - margin - textWidth, yPos);
    };

    // --- Header & Logo ---
    if (config.logoUrl) {
      try {
        const logoWidth = 25;
        const logoHeight = 25;
        const x = (pageWidth - logoWidth) / 2;
        doc.addImage(config.logoUrl, 'PNG', x, y, logoWidth, logoHeight);
        y += logoHeight + 2;
      } catch (err) {
        console.warn("Logo error", err);
      }
    }

    centerText('CORTE DE CAJA (Z)', y, 14, 'bold');
    y += 8;
    centerText(config.name, y, 10);
    y += 10;
    
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.text(`Fecha: ${date}`, margin, y);
    y += 5;
    doc.text(`Cajero: ${cashier}`, margin, y);
    y += 5;
    doc.text(`Turno: ${session?.shift || 'General'}`, margin, y);
    y += 5;
    doc.text(`ID Sesión: ${session?.id || 'N/A'}`, margin, y);
    y += 8;
    
    doc.line(margin, y, pageWidth - margin, y);
    y += 5;
    
    doc.setFont('helvetica', 'bold');
    doc.text('RESUMEN VENTAS', margin, y);
    y += 5;
    doc.setFont('helvetica', 'normal');

    const methods = Object.keys(salesSnapshot);
    if (methods.length === 0) {
       doc.text("(Sin ventas en este turno)", margin, y);
       y += 5;
    } else {
      methods.forEach(method => {
          const total = salesSnapshot[method] || 0;
          doc.text(method.substring(0, 18), margin, y);
          rightText(`${config.currencySymbol}${total.toFixed(2)}`, y);
          y += 5;
      });
    }

    y += 2;
    doc.setFont('helvetica', 'bold');
    doc.text('TOTAL INGRESOS:', margin, y);
    rightText(`${config.currencySymbol}${totalSales.toFixed(2)}`, y);
    y += 8;

    doc.line(margin, y, pageWidth - margin, y);
    y += 5;
    
    centerText('ARQUEO DE EFECTIVO', y, 10, 'bold');
    y += 6;
    
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);

    doc.text(`(+) Fondo Inicial:`, margin, y);
    rightText(`${config.currencySymbol}${(session?.initialAmount || 0).toFixed(2)}`, y);
    y += 5;

    doc.text(`(+) Ventas Efec.:`, margin, y);
    rightText(`${config.currencySymbol}${cashSales.toFixed(2)}`, y);
    y += 5;

    doc.line(margin, y, pageWidth - margin, y);
    y += 5;

    doc.setFont('helvetica', 'bold');
    doc.text(`(=) Esperado:`, margin, y);
    rightText(`${config.currencySymbol}${expected.toFixed(2)}`, y);
    y += 7;

    doc.text(`(-) Real (Caja):`, margin, y);
    rightText(`${config.currencySymbol}${finalReal.toFixed(2)}`, y);
    y += 8;
    
    // Como validamos estrictamente, la diferencia es 0
    doc.setFontSize(11);
    centerText('CUADRE PERFECTO', y, 11, 'bold');
    y += 10;

    if (notes) {
        doc.setFontSize(8);
        doc.setFont('helvetica', 'normal');
        doc.text('Notas:', margin, y);
        y += 4;
        const splitNotes = doc.splitTextToSize(notes, pageWidth - (margin * 2));
        doc.text(splitNotes, margin, y);
    }
    
    doc.save(`Cierre_${session?.id || Date.now()}.pdf`);
  };

  const getShiftIcon = (s: string) => {
    switch(s) {
      case 'Mañana': return <Sun className="w-5 h-5 text-orange-500" />;
      case 'Tarde': return <Sunset className="w-5 h-5 text-purple-500" />;
      case 'Noche': return <Moon className="w-5 h-5 text-blue-500" />;
      default: return <Clock className="w-5 h-5 text-gray-500" />;
    }
  };

  return (
    <div className="p-6 h-full overflow-y-auto bg-gray-50 flex flex-col items-center">
      <div className="w-full max-w-4xl mb-8 flex flex-col md:flex-row justify-between items-center gap-4">
        <div>
           <h1 className="text-2xl font-bold text-gray-900">Control de Caja</h1>
           <p className="text-gray-500">Gestión de aperturas, cierres y arqueos</p>
        </div>
        <div className={`px-4 py-2 rounded-full font-bold flex items-center gap-2 shadow-sm ${currentSession?.status === 'OPEN' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
           {currentSession?.status === 'OPEN' ? <Unlock className="w-4 h-4"/> : <Lock className="w-4 h-4"/>}
           {currentSession?.status === 'OPEN' ? 'CAJA ABIERTA' : 'CAJA CERRADA'}
        </div>
      </div>

      {!currentSession || currentSession.status === 'CLOSED' ? (
        // --- FORMULARIO DE APERTURA ---
        <div className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-md border-t-4 border-blue-600 animate-[fade-in-up_0.3s_ease-out]">
          <div className="text-center mb-6">
            <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-4">
               <Wallet className="w-8 h-8 text-blue-600" />
            </div>
            <h2 className="text-xl font-bold text-gray-800">Apertura de Caja</h2>
            <p className="text-sm text-gray-500">Configura tu sesión de trabajo</p>
          </div>
          
          <form onSubmit={handleOpen}>
            <div className="mb-6">
               <label className="block text-sm font-medium text-gray-700 mb-2">Selecciona el Turno</label>
               <div className="grid grid-cols-3 gap-3">
                  {(['Mañana', 'Tarde', 'Noche'] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setShift(s)}
                      className={`flex flex-col items-center justify-center p-3 rounded-xl border transition-all ${
                        shift === s 
                          ? 'border-blue-500 bg-blue-50 text-blue-700 ring-2 ring-blue-200 shadow-sm' 
                          : 'border-gray-200 bg-gray-50 text-gray-600 hover:bg-white hover:shadow-sm'
                      }`}
                    >
                       {getShiftIcon(s)}
                       <span className="text-xs font-medium mt-2">{s}</span>
                    </button>
                  ))}
               </div>
            </div>

            <label className="block text-sm font-medium text-gray-700 mb-2">Monto Inicial (Fondo)</label>
            <div className="relative mb-8">
               <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
               <input 
                 type="number" 
                 min="0"
                 step="0.01"
                 required
                 value={openingAmount}
                 onChange={(e) => setOpeningAmount(e.target.value)}
                 className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-lg font-semibold"
                 placeholder="0.00"
                 autoFocus
               />
            </div>
            <button 
              type="submit"
              className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3.5 rounded-xl font-bold shadow-lg shadow-blue-200 transition-all flex items-center justify-center"
            >
               <Unlock className="w-5 h-5 mr-2" />
               Abrir Caja
            </button>
          </form>
        </div>
      ) : (
        // --- DASHBOARD DE SESIÓN ACTIVA Y CIERRE ---
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 w-full max-w-5xl">
           {/* Info Card */}
           <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden flex flex-col h-full">
              <div className="bg-gray-50 p-4 border-b border-gray-200 flex justify-between items-center">
                 <h3 className="font-bold text-gray-700">Resumen de Sesión Actual</h3>
                 <div className="flex items-center gap-2 text-sm bg-white px-3 py-1 rounded-full border border-gray-200 shadow-sm text-gray-700">
                    {getShiftIcon(currentSession.shift || 'Mañana')}
                    <span className="font-medium">{currentSession.shift || 'General'}</span>
                 </div>
              </div>
              
              <div className="p-6 flex-1 overflow-y-auto">
                 {/* Fondo Inicial */}
                 <div className="flex justify-between items-center p-4 bg-blue-50 rounded-xl mb-6 border border-blue-100">
                    <span className="text-blue-800 font-medium flex items-center">
                        <Wallet className="w-5 h-5 mr-3" />
                        Fondo Inicial
                    </span>
                    <span className="text-2xl font-bold text-blue-800">{config.currencySymbol}{currentSession.initialAmount.toFixed(2)}</span>
                 </div>

                 <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                    <FileText className="w-3 h-3" />
                    Ventas del Día (Monitor)
                 </h4>
                 
                 <div className="space-y-3 mb-6">
                    {activeMethods.map((method) => {
                        const total = salesByMethod[method] || 0;
                        const isCash = method === 'Efectivo';
                        return (
                            <div key={method} className={`flex justify-between items-center p-3 rounded-lg border transition-colors ${isCash ? 'bg-green-50 border-green-100' : 'bg-gray-50 border-gray-100 hover:bg-gray-100'}`}>
                                <span className={`font-medium flex items-center ${isCash ? 'text-green-700' : 'text-gray-700'}`}>
                                    {isCash ? <DollarSign className="w-4 h-4 mr-2" /> : <CreditCard className="w-4 h-4 mr-2" />}
                                    {method}
                                </span>
                                <span className={`font-bold ${isCash ? 'text-green-800' : 'text-gray-800'}`}>
                                    {config.currencySymbol}{total.toFixed(2)}
                                </span>
                            </div>
                        );
                    })}
                 </div>
                 
                 <div className="border-t-2 border-dashed border-gray-200 pt-4 mt-auto">
                    <div className="flex justify-between items-end">
                       <div className="text-gray-500 text-sm font-medium">
                          Total Ventas
                          <p className="text-xs text-gray-400 font-normal mt-0.5">(Todos los métodos)</p>
                       </div>
                       <span className="text-3xl font-black text-gray-800">{config.currencySymbol}{totalSalesGlobal.toFixed(2)}</span>
                    </div>
                 </div>
              </div>
           </div>

           {/* --- SECCIÓN DE CIERRE CON VALIDACIÓN --- */}
           <div className="bg-white rounded-2xl shadow-lg border-t-4 border-red-500 p-8 h-full flex flex-col justify-center">
              <div className="mb-6 flex items-center text-red-600">
                <div className="p-2 bg-red-100 rounded-lg mr-3">
                   <Lock className="w-6 h-6" />
                </div>
                <div>
                   <h3 className="text-lg font-bold text-gray-900">Arqueo y Cierre</h3>
                   <p className="text-xs text-red-500 font-medium">Todos los montos deben cuadrar exactamente</p>
                </div>
              </div>
              
              <div className="space-y-4 mb-6">
                 {activeMethods.map((method) => {
                   const isCash = method === 'Efectivo';
                   return (
                     <div key={method}>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          {isCash ? 'Efectivo en Caja (Billetes + Monedas)' : `Comprobantes de ${method}`}
                        </label>
                        <div className="relative">
                          {isCash ? (
                             <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                          ) : (
                             <FileText className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                          )}
                          <input 
                            type="number" 
                            min="0"
                            step="0.01"
                            value={countedAmounts[method] || ''}
                            onChange={(e) => handleCountChange(method, e.target.value)}
                            className={`w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 outline-none text-lg font-bold
                              ${(countedAmounts[method] && Math.abs(parseFloat(countedAmounts[method]) - (isCash ? expectedCash : (salesByMethod[method] || 0))) < 0.01) 
                                ? 'border-green-300 focus:ring-green-500 bg-green-50 text-green-900' 
                                : 'border-gray-300 focus:ring-red-500 text-gray-900'
                              }
                            `}
                            placeholder="0.00"
                          />
                          {countedAmounts[method] && (
                            <div className="absolute right-3 top-1/2 -translate-y-1/2">
                               {Math.abs(parseFloat(countedAmounts[method]) - (isCash ? expectedCash : (salesByMethod[method] || 0))) < 0.01 
                                 ? <CheckCircle2 className="w-5 h-5 text-green-500" />
                                 : <XCircle className="w-5 h-5 text-red-400" />
                               }
                            </div>
                          )}
                        </div>
                     </div>
                   );
                 })}
                 
                 <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Notas / Observaciones</label>
                    <textarea 
                       value={notes}
                       onChange={(e) => setNotes(e.target.value)}
                       className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 outline-none resize-none h-20 text-sm"
                       placeholder="Comentarios adicionales..."
                    />
                 </div>
                 
                 <button 
                   type="button" 
                   onClick={handleCloseClick}
                   className="w-full bg-red-600 hover:bg-red-700 text-white py-4 rounded-xl font-bold shadow-lg shadow-red-200 transition-all flex items-center justify-center transform active:scale-[0.98]"
                 >
                    <Printer className="w-5 h-5 mr-2" />
                    Validar y Cerrar Caja
                 </button>
              </div>
           </div>
        </div>
      )}
    </div>
  );
};

export default CashControl;