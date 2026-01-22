
import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
// Fix: Added FileSpreadsheet to the lucide-react imports
import { Printer, FileText, Calendar, Filter, Loader2, Download, FileSpreadsheet } from 'lucide-react';
import { format } from 'date-fns';

const AdminReports: React.FC = () => {
  const { finance, appointments, timeEntries, alProperties, addToast } = useApp();
  const [loading, setLoading] = useState(false);
  const [reportType, setReportType] = useState('FINANCE');

  const handleGenerate = () => {
      setLoading(true);
      setTimeout(() => {
          setLoading(false);
          window.print();
      }, 1000);
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="bg-emerald-950 p-10 rounded-[3rem] text-white flex justify-between items-center shadow-premium">
          <div>
              <h2 className="text-3xl font-black uppercase tracking-tight">Centro de Relatórios</h2>
              <p className="text-emerald-400 text-[10px] font-bold uppercase tracking-widest mt-1">Extração de dados inteligentes</p>
          </div>
          <FileSpreadsheet size={48} className="text-emerald-500 opacity-20" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1 bg-white p-8 rounded-[2.5rem] border shadow-soft space-y-6">
              <h3 className="font-black text-slate-800 uppercase text-xs tracking-widest flex items-center gap-3">
                  <Filter size={18} className="text-blue-500"/> Configuração
              </h3>
              
              <div className="space-y-4">
                  <label className="block text-[10px] font-black text-slate-400 uppercase ml-1">Tipo de Relatório</label>
                  <select 
                    className="w-full bg-slate-50 border rounded-2xl p-4 font-bold text-xs outline-none focus:ring-2 focus:ring-blue-500"
                    value={reportType}
                    onChange={e => setReportType(e.target.value)}
                  >
                      <option value="FINANCE">Fluxo de Caixa Mensal</option>
                      <option value="STAFF">Produtividade da Equipa</option>
                      <option value="AL">Rentabilidade AL</option>
                  </select>

                  <div className="grid grid-cols-2 gap-3">
                      <div>
                          <label className="block text-[10px] font-black text-slate-400 uppercase ml-1 mb-1">Início</label>
                          <input type="date" className="w-full bg-slate-50 border rounded-xl p-3 text-xs font-bold" />
                      </div>
                      <div>
                          <label className="block text-[10px] font-black text-slate-400 uppercase ml-1 mb-1">Fim</label>
                          <input type="date" className="w-full bg-slate-50 border rounded-xl p-3 text-xs font-bold" />
                      </div>
                  </div>
              </div>

              <button 
                onClick={handleGenerate} 
                disabled={loading}
                className="w-full py-5 bg-blue-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-xl flex items-center justify-center gap-3"
              >
                  {loading ? <Loader2 size={18} className="animate-spin"/> : <Printer size={18}/>}
                  GERAR DOCUMENTO
              </button>
          </div>

          <div className="lg:col-span-2 bg-slate-100 rounded-[3.5rem] border-4 border-dashed border-slate-200 flex items-center justify-center p-20 text-center">
              <div className="max-w-xs space-y-4">
                  <div className="w-20 h-20 bg-white rounded-[2rem] shadow-xl flex items-center justify-center mx-auto text-slate-300">
                    <FileText size={40}/>
                  </div>
                  <h4 className="text-slate-400 font-black uppercase text-xs tracking-widest leading-relaxed">Selecione os parâmetros ao lado para pré-visualizar o relatório técnico.</h4>
              </div>
          </div>
      </div>
    </div>
  );
};

export default AdminReports;