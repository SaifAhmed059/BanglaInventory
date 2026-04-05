/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  Mic, 
  MicOff, 
  Package, 
  TrendingUp, 
  History, 
  Plus, 
  Minus, 
  AlertCircle,
  CheckCircle2,
  Loader2,
  Database,
  Search,
  Trash2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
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
import { cn } from './lib/utils';
import { Product, Transaction } from './types';
import { processVoiceCommand } from './lib/gemini';

// Initial dummy data
const INITIAL_PRODUCTS: Product[] = [
  { id: '1', name: 'আলু (Potato)', quantity: 50, unit: 'kg', lastUpdated: new Date().toISOString() },
  { id: '2', name: 'চাল (Rice)', quantity: 120, unit: 'kg', lastUpdated: new Date().toISOString() },
  { id: '3', name: 'ডাল (Lentil)', quantity: 30, unit: 'kg', lastUpdated: new Date().toISOString() },
  { id: '4', name: 'তেল (Oil)', quantity: 15, unit: 'litre', lastUpdated: new Date().toISOString() },
  { id: '5', name: 'সাবান (Soap)', quantity: 45, unit: 'piece', lastUpdated: new Date().toISOString() },
];

export default function App() {
  const [products, setProducts] = useState<Product[]>(() => {
    const saved = localStorage.getItem('inventory_products');
    return saved ? JSON.parse(saved) : INITIAL_PRODUCTS;
  });
  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    const saved = localStorage.getItem('inventory_transactions');
    return saved ? JSON.parse(saved) : [];
  });
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [statusMessage, setStatusMessage] = useState<{ text: string, type: 'success' | 'error' | 'info' } | null>(null);
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    localStorage.setItem('inventory_products', JSON.stringify(products));
  }, [products]);

  useEffect(() => {
    localStorage.setItem('inventory_transactions', JSON.stringify(transactions));
  }, [transactions]);

  const [manualInput, setManualInput] = useState('');

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = async () => {
          const base64Audio = (reader.result as string).split(',')[1];
          handleVoiceCommand({ audioBase64: base64Audio, mimeType: 'audio/webm' });
        };
        
        // Stop all tracks to release the microphone
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsListening(true);
      setStatusMessage({ text: 'Recording... Speak now', type: 'info' });
    } catch (err) {
      console.error('Error accessing microphone:', err);
      setStatusMessage({ text: 'Microphone access denied. Please enable permissions.', type: 'error' });
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isListening) {
      mediaRecorderRef.current.stop();
      setIsListening(false);
    }
  };

  const toggleListening = () => {
    if (isListening) {
      stopRecording();
    } else {
      setTranscript('');
      setStatusMessage(null);
      startRecording();
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualInput.trim()) return;
    setTranscript(manualInput);
    handleVoiceCommand({ text: manualInput });
    setManualInput('');
  };

  const handleVoiceCommand = async (input: { text?: string, audioBase64?: string, mimeType?: string }) => {
    setIsProcessing(true);
    setStatusMessage({ text: 'Processing dialect with AI...', type: 'info' });

    const result = await processVoiceCommand(input);

    if (!result || result.intent === 'UNKNOWN') {
      setStatusMessage({ text: 'Could not understand the command. Try speaking clearly or use manual input.', type: 'error' });
      setIsProcessing(false);
      return;
    }

    const { intent, product_name, quantity, unit, dialect_detected, standard_bangla } = result;
    setTranscript(standard_bangla);

    setProducts(prev => {
      const existingProductIndex = prev.findIndex(p => 
        p.name.toLowerCase().includes(product_name.toLowerCase()) || 
        product_name.toLowerCase().includes(p.name.toLowerCase())
      );

      let newProducts = [...prev];
      let actualProductName = product_name;

      if (existingProductIndex > -1) {
        const product = newProducts[existingProductIndex];
        actualProductName = product.name;
        if (intent === 'ADD_PRODUCT') {
          newProducts[existingProductIndex] = { ...product, quantity: product.quantity + quantity, lastUpdated: new Date().toISOString() };
        } else if (intent === 'SELL_PRODUCT') {
          if (product.quantity < quantity) {
            setStatusMessage({ text: `Insufficient stock for ${product.name}. Current: ${product.quantity}`, type: 'error' });
            return prev;
          }
          newProducts[existingProductIndex] = { ...product, quantity: product.quantity - quantity, lastUpdated: new Date().toISOString() };
        }
      } else {
        if (intent === 'ADD_PRODUCT') {
          newProducts.push({
            id: Math.random().toString(36).substr(2, 9),
            name: product_name,
            quantity: quantity,
            unit: unit || 'piece',
            lastUpdated: new Date().toISOString()
          });
        } else {
          setStatusMessage({ text: `Product "${product_name}" not found in inventory.`, type: 'error' });
          return prev;
        }
      }

      // Add transaction record
      const newTransaction: Transaction = {
        id: Math.random().toString(36).substr(2, 9),
        type: intent === 'ADD_PRODUCT' ? 'ADD' : 'SELL',
        productName: actualProductName,
        quantity,
        timestamp: new Date().toISOString(),
        originalDialect: dialect_detected,
        standardBangla: standard_bangla
      };
      setTransactions(t => [newTransaction, ...t].slice(0, 50));

      setStatusMessage({ 
        text: `${intent === 'ADD_PRODUCT' ? 'Added' : 'Sold'} ${quantity} ${unit || ''} ${actualProductName}. (Dialect: ${dialect_detected})`, 
        type: 'success' 
      });
      return newProducts;
    });

    setIsProcessing(false);
  };

  const deleteProduct = (id: string) => {
    setProducts(prev => prev.filter(p => p.id !== id));
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans pb-20">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-emerald-600 p-2 rounded-lg">
              <Database className="text-white w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-slate-800">
              Bangla <span className="text-emerald-600">Inventory</span>
            </h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex flex-col items-end">
              <span className="text-xs text-slate-500 font-medium uppercase tracking-wider">Status</span>
              <span className="text-sm font-semibold text-emerald-600 flex items-center gap-1">
                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                Online & Ready
              </span>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: Voice & Status */}
        <div className="lg:col-span-1 space-y-6">
          <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 overflow-hidden relative">
            <div className="absolute top-0 right-0 p-4 opacity-5">
              <Mic className="w-24 h-24" />
            </div>
            
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <Mic className="w-5 h-5 text-emerald-600" />
              Voice Command
            </h2>
            
            <div className="flex flex-col items-center justify-center py-8 space-y-6">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={toggleListening}
                disabled={isProcessing}
                className={cn(
                  "w-24 h-24 rounded-full flex items-center justify-center shadow-lg transition-all duration-300",
                  isListening ? "bg-red-500 shadow-red-200" : "bg-emerald-600 shadow-emerald-200",
                  isProcessing && "opacity-50 cursor-not-allowed"
                )}
              >
                {isListening ? (
                  <MicOff className="w-10 h-10 text-white animate-pulse" />
                ) : (
                  <Mic className="w-10 h-10 text-white" />
                )}
              </motion.button>
              
              <div className="text-center">
                <p className="text-sm font-medium text-slate-500">
                  {isListening ? "Listening... Speak now" : isProcessing ? "Analyzing Dialect..." : "Tap to speak in your dialect"}
                </p>
                <p className="text-xs text-slate-400 mt-1 italic">
                  Supports: Dhaka, Sylhet, Chattogram, Noakhali...
                </p>
              </div>
            </div>

            <AnimatePresence mode="wait">
              {transcript && (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="bg-slate-50 rounded-xl p-4 border border-slate-100"
                >
                  <span className="text-xs font-bold text-slate-400 uppercase block mb-1">You said:</span>
                  <p className="text-slate-700 font-medium">"{transcript}"</p>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="mt-8 pt-6 border-t border-slate-100">
              <p className="text-xs font-bold text-slate-400 uppercase mb-3">Or Type Command (Manual Fallback)</p>
              <form onSubmit={handleManualSubmit} className="flex gap-2">
                <input 
                  type="text" 
                  value={manualInput}
                  onChange={(e) => setManualInput(e.target.value)}
                  placeholder="e.g. ৫ কেজি আলু যোগ করো"
                  className="flex-1 px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 transition-all"
                />
                <button 
                  type="submit"
                  disabled={isProcessing || !manualInput.trim()}
                  className="bg-emerald-600 text-white p-2 rounded-xl hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <Plus className="w-5 h-5" />
                </button>
              </form>
            </div>
          </section>

          <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2 text-slate-800">
              <History className="w-5 h-5 text-emerald-600" />
              Recent Activity
            </h2>
            <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
              {transactions.length === 0 ? (
                <div className="text-center py-8 text-slate-400">
                  <p className="text-sm">No transactions yet</p>
                </div>
              ) : (
                transactions.map((t) => (
                  <div key={t.id} className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <div className={cn(
                      "p-2 rounded-lg shrink-0",
                      t.type === 'ADD' ? "bg-emerald-100 text-emerald-600" : "bg-orange-100 text-orange-600"
                    )}>
                      {t.type === 'ADD' ? <Plus className="w-4 h-4" /> : <Minus className="w-4 h-4" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-start">
                        <p className="text-sm font-bold text-slate-800 truncate">{t.productName}</p>
                        <span className="text-[10px] font-medium text-slate-400">
                          {new Date(t.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500">
                        {t.type === 'ADD' ? 'Added' : 'Sold'} {t.quantity} units
                      </p>
                      {t.originalDialect && (
                        <div className="mt-1 flex items-center gap-1">
                          <span className="text-[10px] bg-white px-1.5 py-0.5 rounded border border-slate-200 text-slate-400 font-bold">
                            {t.originalDialect}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>

        {/* Right Column: Dashboard & Inventory */}
        <div className="lg:col-span-2 space-y-6">
          {/* Stats Overview */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex items-center gap-4">
              <div className="bg-emerald-100 p-3 rounded-xl text-emerald-600">
                <Package className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-500">Total Products</p>
                <p className="text-2xl font-bold text-slate-800">{products.length}</p>
              </div>
            </div>
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex items-center gap-4">
              <div className="bg-blue-100 p-3 rounded-xl text-blue-600">
                <TrendingUp className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-500">Total Stock</p>
                <p className="text-2xl font-bold text-slate-800">
                  {products.reduce((acc, p) => acc + p.quantity, 0)}
                </p>
              </div>
            </div>
          </div>

          {/* Chart */}
          <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
            <h2 className="text-lg font-semibold mb-6 flex items-center gap-2 text-slate-800">
              <TrendingUp className="w-5 h-5 text-emerald-600" />
              Stock Levels
            </h2>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={products}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis 
                    dataKey="name" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: '#64748b', fontSize: 12 }}
                    dy={10}
                  />
                  <YAxis 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: '#64748b', fontSize: 12 }}
                  />
                  <Tooltip 
                    cursor={{ fill: '#f8fafc' }}
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  />
                  <Bar dataKey="quantity" radius={[6, 6, 0, 0]}>
                    {products.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.quantity < 20 ? '#f43f5e' : '#10b981'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Inventory Table */}
          <section className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-lg font-semibold flex items-center gap-2 text-slate-800">
                <Database className="w-5 h-5 text-emerald-600" />
                Inventory List
              </h2>
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input 
                  type="text" 
                  placeholder="Search products..." 
                  className="pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 transition-all"
                />
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/50">
                    <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Product Name</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider text-center">Stock</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Unit</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Last Updated</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {products.map((product) => (
                    <tr key={product.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-6 py-4">
                        <p className="text-sm font-bold text-slate-800">{product.name}</p>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span className={cn(
                          "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold",
                          product.quantity < 20 ? "bg-red-100 text-red-600" : "bg-emerald-100 text-emerald-600"
                        )}>
                          {product.quantity}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-xs font-medium text-slate-500">{product.unit}</span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-xs text-slate-400">
                          {new Date(product.lastUpdated).toLocaleDateString()}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button 
                          onClick={() => deleteProduct(product.id)}
                          className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </main>

      {/* Mobile Voice Float */}
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 lg:hidden">
        <motion.button
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          onClick={toggleListening}
          className={cn(
            "w-16 h-16 rounded-full flex items-center justify-center shadow-xl",
            isListening ? "bg-red-500" : "bg-emerald-600"
          )}
        >
          {isListening ? <MicOff className="text-white" /> : <Mic className="text-white" />}
        </motion.button>
      </div>
    </div>
  );
}
