/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Plus, 
  Minus, 
  TrendingUp, 
  TrendingDown, 
  Wallet, 
  Calendar,
  Trash2,
  ChevronLeft,
  ChevronRight,
  BarChart3,
  FileText,
  Download,
  LayoutDashboard,
  Printer
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell
} from 'recharts';
import { 
  format, 
  startOfMonth, 
  endOfMonth, 
  eachDayOfInterval, 
  isSameDay, 
  parseISO,
  subMonths,
  addMonths
} from 'date-fns';
import { ko } from 'date-fns/locale';
import { motion, AnimatePresence } from 'motion/react';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

// --- Types ---

type EntryType = 'revenue' | 'expense';
type TabType = 'dashboard' | 'quotation';

interface Transaction {
  id: string;
  date: string; // ISO string
  type: EntryType;
  amount: number;
  category: string;
  memo: string;
}

interface QuotationItem {
  id: string;
  name: string;
  quantity: number;
  unitPrice: number;
}

// --- Constants ---

const REVENUE_CATEGORIES = ['매장 판매', '배달 앱', '기타 수익'];
const EXPENSE_CATEGORIES = ['재료비', '임대료', '인건비', '공과금', '기타 지출'];

// --- Components ---

export default function App() {
  const [activeTab, setActiveTab] = useState<TabType>('dashboard');
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [showForm, setShowForm] = useState(false);
  const [formType, setFormType] = useState<EntryType>('revenue');

  // Load data
  useEffect(() => {
    const saved = localStorage.getItem('shop_ledger_data');
    if (saved) {
      try {
        setTransactions(JSON.parse(saved));
      } catch (e) {
        console.error('Failed to load data', e);
      }
    }
  }, []);

  // Save data
  useEffect(() => {
    localStorage.setItem('shop_ledger_data', JSON.stringify(transactions));
  }, [transactions]);

  // Calculations
  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);

  const monthlyTransactions = useMemo(() => {
    return transactions.filter(t => {
      const d = parseISO(t.date);
      return d >= monthStart && d <= monthEnd;
    });
  }, [transactions, monthStart, monthEnd]);

  const totalRevenue = monthlyTransactions
    .filter(t => t.type === 'revenue')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalExpense = monthlyTransactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const netProfit = totalRevenue - totalExpense;

  // Chart Data
  const chartData = useMemo(() => {
    const days = eachDayOfInterval({ start: monthStart, end: monthEnd });
    return days.map(day => {
      const dayStr = format(day, 'yyyy-MM-dd');
      const dayTransactions = monthlyTransactions.filter(t => t.date.startsWith(dayStr));
      const revenue = dayTransactions
        .filter(t => t.type === 'revenue')
        .reduce((sum, t) => sum + t.amount, 0);
      const expense = dayTransactions
        .filter(t => t.type === 'expense')
        .reduce((sum, t) => sum + t.amount, 0);
      
      return {
        name: format(day, 'd일'),
        revenue,
        expense,
        profit: revenue - expense,
        fullDate: dayStr
      };
    });
  }, [monthlyTransactions, monthStart, monthEnd]);

  const addTransaction = (t: Omit<Transaction, 'id'>) => {
    const newTransaction = { ...t, id: crypto.randomUUID() };
    setTransactions(prev => [newTransaction, ...prev]);
    setShowForm(false);
  };

  const deleteTransaction = (id: string) => {
    setTransactions(prev => prev.filter(t => t.id !== id));
  };

  return (
    <div className="min-h-screen p-4 md:p-8 max-w-6xl mx-auto">
      {/* Header */}
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-4xl font-extrabold tracking-tighter uppercase mb-1">
            가게 장부 <span className="bg-yellow-300 px-2 brutal-border">대시보드</span>
          </h1>
          <p className="text-sm font-bold opacity-70">오늘의 성장을 기록하세요</p>
        </div>
        
        <nav className="flex gap-2">
          <button 
            onClick={() => setActiveTab('dashboard')}
            className={`brutal-btn flex items-center gap-2 ${activeTab === 'dashboard' ? 'bg-yellow-300' : 'bg-white'}`}
          >
            <LayoutDashboard size={20} /> 대시보드
          </button>
          <button 
            onClick={() => setActiveTab('quotation')}
            className={`brutal-btn flex items-center gap-2 ${activeTab === 'quotation' ? 'bg-yellow-300' : 'bg-white'}`}
          >
            <FileText size={20} /> 견적서 만들기
          </button>
        </nav>
      </header>

      {activeTab === 'dashboard' ? (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          key="dashboard"
        >
          {/* Month Selector */}
          <div className="flex justify-center mb-8">
            <div className="flex items-center gap-4 brutal-card py-2 px-4">
              <button 
                onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
                className="p-1 hover:bg-black hover:text-white transition-colors"
              >
                <ChevronLeft size={24} />
              </button>
              <span className="text-xl font-black min-w-[120px] text-center">
                {format(currentMonth, 'yyyy년 MM월')}
              </span>
              <button 
                onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
                className="p-1 hover:bg-black hover:text-white transition-colors"
              >
                <ChevronRight size={24} />
              </button>
            </div>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <StatCard 
              title="이번 달 총 매출" 
              value={totalRevenue} 
              icon={<TrendingUp className="text-emerald-500" />} 
              color="bg-emerald-50"
              borderColor="border-emerald-500"
            />
            <StatCard 
              title="이번 달 총 지출" 
              value={totalExpense} 
              icon={<TrendingDown className="text-rose-500" />} 
              color="bg-rose-50"
              borderColor="border-rose-500"
            />
            <StatCard 
              title="이번 달 순이익" 
              value={netProfit} 
              icon={<Wallet className="text-blue-500" />} 
              color="bg-blue-50"
              borderColor="border-blue-500"
              isProfit
            />
          </div>

          {/* Main Content Area */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Chart Section */}
            <div className="lg:col-span-2 brutal-card flex flex-col gap-4">
              <div className="flex justify-between items-center">
                <h2 className="text-2xl font-black flex items-center gap-2">
                  <BarChart3 /> 일별 매출 현황
                </h2>
              </div>
              <div className="h-[300px] w-full mt-4">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#ddd" />
                    <XAxis 
                      dataKey="name" 
                      axisLine={{ stroke: '#000', strokeWidth: 2 }}
                      tick={{ fill: '#000', fontWeight: 'bold', fontSize: 12 }}
                    />
                    <YAxis 
                      axisLine={{ stroke: '#000', strokeWidth: 2 }}
                      tick={{ fill: '#000', fontWeight: 'bold', fontSize: 12 }}
                      tickFormatter={(value) => `${(value / 10000).toLocaleString()}만`}
                    />
                    <Tooltip 
                      contentStyle={{ 
                        border: '4px solid black', 
                        borderRadius: '0px',
                        fontWeight: 'bold',
                        boxShadow: '4px 4px 0px 0px rgba(0,0,0,1)'
                      }}
                      formatter={(value: number) => [`${value.toLocaleString()}원`, '']}
                    />
                    <Bar dataKey="revenue" radius={[0, 0, 0, 0]}>
                      {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.revenue >= entry.expense ? '#10b981' : '#f43f5e'} stroke="#000" strokeWidth={2} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Action & Recent List */}
            <div className="flex flex-col gap-6">
              <div className="grid grid-cols-2 gap-4">
                <button 
                  onClick={() => { setFormType('revenue'); setShowForm(true); }}
                  className="brutal-btn bg-emerald-400 flex flex-col items-center justify-center gap-2 py-6"
                >
                  <Plus size={32} />
                  <span className="text-lg">매출 기록</span>
                </button>
                <button 
                  onClick={() => { setFormType('expense'); setShowForm(true); }}
                  className="brutal-btn bg-rose-400 flex flex-col items-center justify-center gap-2 py-6"
                >
                  <Minus size={32} />
                  <span className="text-lg">지출 기록</span>
                </button>
              </div>

              <div className="brutal-card flex-1 overflow-hidden flex flex-col">
                <h2 className="text-xl font-black mb-4 flex items-center gap-2">
                  <Calendar size={20} /> 최근 내역
                </h2>
                <div className="flex-1 overflow-y-auto pr-2 space-y-3 custom-scrollbar">
                  {monthlyTransactions.length === 0 ? (
                    <p className="text-center py-10 font-bold opacity-50">기록된 내역이 없습니다.</p>
                  ) : (
                    monthlyTransactions.map(t => (
                      <div key={t.id} className="border-2 border-black p-3 flex justify-between items-center bg-white hover:bg-gray-50 transition-colors group">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className={`text-xs font-black px-1 border border-black ${t.type === 'revenue' ? 'bg-emerald-200' : 'bg-rose-200'}`}>
                              {t.type === 'revenue' ? '매출' : '지출'}
                            </span>
                            <span className="text-xs font-bold opacity-60">{format(parseISO(t.date), 'MM/dd')}</span>
                          </div>
                          <div className="font-bold">{t.memo || t.category}</div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className={`font-black ${t.type === 'revenue' ? 'text-emerald-600' : 'text-rose-600'}`}>
                            {t.type === 'revenue' ? '+' : '-'}{t.amount.toLocaleString()}원
                          </span>
                          <button 
                            onClick={() => deleteTransaction(t.id)}
                            className="opacity-0 group-hover:opacity-100 p-1 hover:bg-rose-100 text-rose-600 transition-all"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      ) : (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          key="quotation"
        >
          <QuotationCreator />
        </motion.div>
      )}

      {/* Modal Form */}
      <AnimatePresence>
        {showForm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="brutal-card w-full max-w-md bg-white"
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-black">
                  {formType === 'revenue' ? '💰 매출 기록하기' : '💸 지출 기록하기'}
                </h2>
                <button onClick={() => setShowForm(false)} className="font-black text-2xl hover:rotate-90 transition-transform">×</button>
              </div>

              <TransactionForm 
                type={formType} 
                onSubmit={addTransaction} 
                onCancel={() => setShowForm(false)} 
              />
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <footer className="mt-12 text-center text-sm font-bold opacity-40">
        © 2026 가게 장부 대시보드 | 소상공인을 응원합니다
      </footer>
    </div>
  );
}

// --- Sub-components ---

function StatCard({ title, value, icon, color, borderColor, isProfit = false }: { 
  title: string; 
  value: number; 
  icon: React.ReactNode;
  color: string;
  borderColor: string;
  isProfit?: boolean;
}) {
  return (
    <div className={`brutal-card ${color} ${borderColor} border-4`}>
      <div className="flex justify-between items-start mb-2">
        <span className="text-sm font-black uppercase tracking-wider opacity-70">{title}</span>
        <div className="p-2 bg-white brutal-border border-2 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
          {icon}
        </div>
      </div>
      <div className="text-3xl font-black tabular-nums">
        {isProfit && value > 0 && '+'}
        {value.toLocaleString()}원
      </div>
    </div>
  );
}

function TransactionForm({ type, onSubmit, onCancel }: { 
  type: EntryType; 
  onSubmit: (t: Omit<Transaction, 'id'>) => void;
  onCancel: () => void;
}) {
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState(type === 'revenue' ? REVENUE_CATEGORIES[0] : EXPENSE_CATEGORIES[0]);
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [memo, setMemo] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || isNaN(Number(amount))) return;

    onSubmit({
      type,
      amount: Number(amount),
      category,
      date: new Date(date).toISOString(),
      memo
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="space-y-2">
        <label className="block text-sm font-black">날짜</label>
        <input 
          type="date" 
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="w-full brutal-border p-3 font-bold focus:bg-yellow-50 outline-none"
          required
        />
      </div>

      <div className="space-y-2">
        <label className="block text-sm font-black">금액 (원)</label>
        <input 
          type="number" 
          placeholder="0"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          className="w-full brutal-border p-3 font-bold text-xl focus:bg-yellow-50 outline-none"
          required
        />
      </div>

      <div className="space-y-2">
        <label className="block text-sm font-black">분류</label>
        <select 
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="w-full brutal-border p-3 font-bold appearance-none bg-white focus:bg-yellow-50 outline-none"
        >
          {(type === 'revenue' ? REVENUE_CATEGORIES : EXPENSE_CATEGORIES).map(cat => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>
      </div>

      <div className="space-y-2">
        <label className="block text-sm font-black">메모 (선택)</label>
        <input 
          type="text" 
          placeholder="간단한 메모를 남겨주세요"
          value={memo}
          onChange={(e) => setMemo(e.target.value)}
          className="w-full brutal-border p-3 font-bold focus:bg-yellow-50 outline-none"
        />
      </div>

      <div className="flex gap-4 pt-4">
        <button 
          type="button" 
          onClick={onCancel}
          className="flex-1 brutal-btn bg-gray-200"
        >
          취소
        </button>
        <button 
          type="submit" 
          className={`flex-1 brutal-btn ${type === 'revenue' ? 'bg-emerald-400' : 'bg-rose-400'}`}
        >
          저장하기
        </button>
      </div>
    </form>
  );
}

function QuotationCreator() {
  const [clientName, setClientName] = useState('');
  const [items, setItems] = useState<QuotationItem[]>([
    { id: crypto.randomUUID(), name: '', quantity: 1, unitPrice: 0 }
  ]);
  const quotationRef = useRef<HTMLDivElement>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  const addItem = () => {
    setItems([...items, { id: crypto.randomUUID(), name: '', quantity: 1, unitPrice: 0 }]);
  };

  const removeItem = (id: string) => {
    if (items.length > 1) {
      setItems(items.filter(item => item.id !== id));
    }
  };

  const updateItem = (id: string, field: keyof QuotationItem, value: string | number) => {
    setItems(items.map(item => {
      if (item.id === id) {
        return { ...item, [field]: value };
      }
      return item;
    }));
  };

  const supplyAmount = items.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);
  const vat = Math.floor(supplyAmount * 0.1);
  const totalAmount = supplyAmount + vat;

  const downloadPDF = async () => {
    if (!quotationRef.current) return;
    setIsGenerating(true);
    
    try {
      // 폰트 로딩 완료 대기
      await document.fonts.ready;

      const element = quotationRef.current;
      
      // 캡처 옵션 최적화
      const canvas = await html2canvas(element, {
        scale: 2, // 고화질을 위해 2배율 적용
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
        // 요소의 실제 크기를 캡처하도록 설정
        width: element.offsetWidth,
        height: element.offsetHeight,
        onclone: (clonedDoc) => {
          // 복제된 문서에서 스타일이 깨지지 않도록 보정 가능
          const clonedElement = clonedDoc.querySelector('[ref="quotationRef"]') as HTMLElement;
          if (clonedElement) {
            clonedElement.style.fontFamily = "'Pretendard', sans-serif";
          }
        }
      });
      
      const imgData = canvas.toDataURL('image/jpeg', 1.0);
      const pdf = new jsPDF('p', 'mm', 'a4');
      
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      
      const imgWidth = pageWidth;
      const imgHeight = (canvas.height * pageWidth) / canvas.width;
      
      let heightLeft = imgHeight;
      let position = 0;
      
      // 첫 페이지 추가
      pdf.addImage(imgData, 'JPEG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;
      
      // 내용이 길어 한 페이지를 넘을 경우 다음 페이지 추가
      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'JPEG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }
      
      const fileName = `견적서_${clientName || '거래처'}_${format(new Date(), 'yyyyMMdd')}.pdf`;
      pdf.save(fileName);
      
    } catch (error) {
      console.error('PDF 생성 실패:', error);
      // 사용자에게 알림 (커스텀 UI 대신 콘솔 로그 및 상태로 처리 권장되나 명시적 확인을 위해)
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
      {/* Input Section */}
      <div className="brutal-card flex flex-col gap-6">
        <h2 className="text-2xl font-black">견적 정보 입력</h2>
        
        <div className="space-y-2">
          <label className="block text-sm font-black">거래처 이름</label>
          <input 
            type="text" 
            placeholder="거래처명을 입력하세요"
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
            className="w-full brutal-border p-3 font-bold focus:bg-yellow-50 outline-none"
          />
        </div>

        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <label className="text-sm font-black">상품 목록</label>
            <button onClick={addItem} className="brutal-btn py-1 px-3 bg-emerald-300 text-sm flex items-center gap-1">
              <Plus size={16} /> 상품 추가
            </button>
          </div>
          
          <div className="space-y-3">
            {items.map((item, index) => (
              <div key={item.id} className="grid grid-cols-12 gap-2 items-end">
                <div className="col-span-1 flex items-center justify-center font-black pb-3">
                  {index + 1}
                </div>
                <div className="col-span-4 space-y-1">
                  <span className="text-[10px] font-bold opacity-50">상품명</span>
                  <input 
                    type="text" 
                    value={item.name}
                    onChange={(e) => updateItem(item.id, 'name', e.target.value)}
                    className="w-full brutal-border p-2 text-sm font-bold focus:bg-yellow-50 outline-none"
                  />
                </div>
                <div className="col-span-2 space-y-1">
                  <span className="text-[10px] font-bold opacity-50">수량</span>
                  <input 
                    type="number" 
                    value={item.quantity}
                    onChange={(e) => updateItem(item.id, 'quantity', Number(e.target.value))}
                    className="w-full brutal-border p-2 text-sm font-bold focus:bg-yellow-50 outline-none"
                  />
                </div>
                <div className="col-span-4 space-y-1">
                  <span className="text-[10px] font-bold opacity-50">단가</span>
                  <input 
                    type="number" 
                    value={item.unitPrice}
                    onChange={(e) => updateItem(item.id, 'unitPrice', Number(e.target.value))}
                    className="w-full brutal-border p-2 text-sm font-bold focus:bg-yellow-50 outline-none"
                  />
                </div>
                <div className="col-span-1 pb-1">
                  <button 
                    onClick={() => removeItem(item.id)}
                    className="p-2 text-rose-500 hover:bg-rose-50 transition-colors"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Preview Section */}
      <div className="flex flex-col gap-6">
        <div className="brutal-card bg-white overflow-hidden" style={{ minHeight: '600px' }}>
          <div ref={quotationRef} className="p-8 bg-white text-black font-sans" style={{ backgroundColor: '#ffffff', color: '#000000' }}>
            <div className="flex justify-between items-start border-b-4 border-black pb-6 mb-8" style={{ borderBottomColor: '#000000' }}>
              <div>
                <h1 className="text-5xl font-black tracking-tighter mb-2">견 적 서</h1>
                <p className="text-sm font-bold opacity-60">No. {format(new Date(), 'yyyyMMdd')}-01</p>
              </div>
              <div className="text-right">
                <p className="text-xl font-black underline decoration-yellow-300 decoration-4 underline-offset-4" style={{ textDecorationColor: '#fde047' }}>
                  {clientName || '(거래처명)'} 귀하
                </p>
                <p className="mt-4 text-sm font-bold">발행일: {format(new Date(), 'yyyy년 MM월 dd일')}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-8 mb-8">
              <div className="brutal-border p-4 bg-gray-50" style={{ backgroundColor: '#f9fafb', borderColor: '#000000' }}>
                <p className="text-xs font-black opacity-50 mb-1 uppercase">공급자 정보</p>
                <p className="font-black text-lg">우리 가게</p>
                <p className="text-sm font-bold">대표자: 홍길동</p>
                <p className="text-sm font-bold">연락처: 010-1234-5678</p>
              </div>
              <div className="flex flex-col justify-end items-end">
                <p className="text-sm font-bold mb-1">아래와 같이 견적합니다.</p>
                <div className="text-2xl font-black bg-black text-white px-4 py-2" style={{ backgroundColor: '#000000', color: '#ffffff' }}>
                  합계: {totalAmount.toLocaleString()}원
                </div>
              </div>
            </div>

            <table className="w-full border-collapse border-2 border-black mb-8" style={{ borderColor: '#000000', borderStyle: 'solid' }}>
              <thead>
                <tr className="bg-gray-100" style={{ backgroundColor: '#f3f4f6' }}>
                  <th className="border-2 border-black p-2 text-sm font-black" style={{ borderColor: '#000000' }}>번호</th>
                  <th className="border-2 border-black p-2 text-sm font-black" style={{ borderColor: '#000000' }}>품명</th>
                  <th className="border-2 border-black p-2 text-sm font-black" style={{ borderColor: '#000000' }}>수량</th>
                  <th className="border-2 border-black p-2 text-sm font-black" style={{ borderColor: '#000000' }}>단가</th>
                  <th className="border-2 border-black p-2 text-sm font-black" style={{ borderColor: '#000000' }}>금액</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item, index) => (
                  <tr key={item.id}>
                    <td className="border-2 border-black p-2 text-center text-sm font-bold" style={{ borderColor: '#000000' }}>{index + 1}</td>
                    <td className="border-2 border-black p-2 text-sm font-bold" style={{ borderColor: '#000000' }}>{item.name || '-'}</td>
                    <td className="border-2 border-black p-2 text-center text-sm font-bold" style={{ borderColor: '#000000' }}>{item.quantity.toLocaleString()}</td>
                    <td className="border-2 border-black p-2 text-right text-sm font-bold" style={{ borderColor: '#000000' }}>{item.unitPrice.toLocaleString()}</td>
                    <td className="border-2 border-black p-2 text-right text-sm font-bold" style={{ borderColor: '#000000' }}>{(item.quantity * item.unitPrice).toLocaleString()}</td>
                  </tr>
                ))}
                {/* Fill empty rows for aesthetic */}
                {Array.from({ length: Math.max(0, 5 - items.length) }).map((_, i) => (
                  <tr key={`empty-${i}`} className="h-10">
                    <td className="border-2 border-black p-2" style={{ borderColor: '#000000' }}></td>
                    <td className="border-2 border-black p-2" style={{ borderColor: '#000000' }}></td>
                    <td className="border-2 border-black p-2" style={{ borderColor: '#000000' }}></td>
                    <td className="border-2 border-black p-2" style={{ borderColor: '#000000' }}></td>
                    <td className="border-2 border-black p-2" style={{ borderColor: '#000000' }}></td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-gray-50" style={{ backgroundColor: '#f9fafb' }}>
                  <td colSpan={4} className="border-2 border-black p-2 text-right font-black" style={{ borderColor: '#000000' }}>공급가액</td>
                  <td className="border-2 border-black p-2 text-right font-black" style={{ borderColor: '#000000' }}>{supplyAmount.toLocaleString()}</td>
                </tr>
                <tr className="bg-gray-50" style={{ backgroundColor: '#f9fafb' }}>
                  <td colSpan={4} className="border-2 border-black p-2 text-right font-black" style={{ borderColor: '#000000' }}>부가세 (10%)</td>
                  <td className="border-2 border-black p-2 text-right font-black" style={{ borderColor: '#000000' }}>{vat.toLocaleString()}</td>
                </tr>
                <tr className="bg-yellow-100" style={{ backgroundColor: '#fef9c3' }}>
                  <td colSpan={4} className="border-2 border-black p-2 text-right text-lg font-black uppercase" style={{ borderColor: '#000000' }}>합계 금액</td>
                  <td className="border-2 border-black p-2 text-right text-lg font-black" style={{ borderColor: '#000000' }}>{totalAmount.toLocaleString()}</td>
                </tr>
              </tfoot>
            </table>

            <div className="text-center mt-12">
              <p className="text-sm font-bold opacity-60 italic">상기 견적은 발행일로부터 7일간 유효합니다.</p>
            </div>
          </div>
        </div>

        <button 
          onClick={downloadPDF}
          disabled={isGenerating}
          className="brutal-btn bg-blue-400 w-full py-6 flex items-center justify-center gap-3 text-xl disabled:opacity-50"
        >
          {isGenerating ? (
            <>파일 생성 중...</>
          ) : (
            <>
              <Download size={28} /> 견적서 PDF 다운로드
            </>
          )}
        </button>
      </div>
    </div>
  );
}
