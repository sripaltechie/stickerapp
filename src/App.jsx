import React, { useState, useEffect, useRef } from 'react';
import { Printer, Plus, Trash2, Layout, Database, Tag, Save, FileText, Settings, Edit3, RefreshCw, Search, Grid, Loader2, CheckCircle, AlertCircle, ChevronDown } from 'lucide-react';

// --- API CONFIGURATION ---
const API_URL = './api.php'; 

// --- COMPONENTS ---

// 1. Toast Notification
const Toast = ({ message, type, onClose }) => {
  useEffect(() => {
    const timer = setTimeout(() => onClose(), 3000);
    return () => clearTimeout(timer);
  }, [onClose]);

  if (!message) return null;

  return (
    <div className={`fixed top-4 right-4 z-50 flex items-center gap-2 px-4 py-3 rounded-lg shadow-xl text-white transform transition-all duration-300 animate-in slide-in-from-right ${type === 'error' ? 'bg-red-600' : 'bg-green-600'}`}>
      {type === 'error' ? <AlertCircle className="w-5 h-5"/> : <CheckCircle className="w-5 h-5"/>}
      <span className="text-sm font-bold">{message}</span>
    </div>
  );
};

// 2. Barcode Generator
const Barcode = ({ value, className, options }) => {
  const svgRef = useRef(null);
  useEffect(() => {
    if (window.JsBarcode && svgRef.current) {
      try {
        window.JsBarcode(svgRef.current, value, {
          format: "CODE128", width: 1.5, height: 30, displayValue: true, fontSize: 10, fontOptions: "bold", margin: 0, background: "#ffffff", lineColor: "#000000", ...options
        });
      } catch (e) { console.error(e); }
    }
  }, [value, options]);
  return <svg ref={svgRef} className={className} />;
};

const SIZE_SETS = {
  'NONE': [],
  'M-XXL': ['M', 'L', 'XL', 'XXL'],
  'S-XL': ['S', 'M', 'L', 'XL'],
  '3XL-5XL': ['3XL', '4XL', '5XL'],
  '3XL & 4XL': ['3XL', '4XL']
};

export default function App() {
  // --- STATE ---
  const [products, setProducts] = useState([]);
  const [activeTab, setActiveTab] = useState('designer');
  const [printQueue, setPrintQueue] = useState([]);
  const [isPrintMode, setIsPrintMode] = useState(false);
  const [libLoaded, setLibLoaded] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  
  // UX State
  const [isLoading, setIsLoading] = useState(false); // Global loading (fetch)
  const [isSaving, setIsSaving] = useState(false);   // Save button loading
  const [toast, setToast] = useState({ message: '', type: '' });
  const [quickLoadTerm, setQuickLoadTerm] = useState('');
  const [showQuickLoadDropdown, setShowQuickLoadDropdown] = useState(false);

  const [stickerConfig, setStickerConfig] = useState({ width: 40, height: 60 });

  const [formData, setFormData] = useState({
    id: '', templateName: '', style: '', size: '', color: '', price: '', 
    sellPrice: '', offerPrice: '', discount: '', barcode: '', index: '', batchSizeMode: 'NONE'
  });

  // --- EFFECTS ---
  useEffect(() => {
    const script = document.createElement('script');
    script.src = "https://cdn.jsdelivr.net/npm/jsbarcode@3.11.5/dist/JsBarcode.all.min.js";
    script.async = true;
    script.onload = () => setLibLoaded(true);
    document.body.appendChild(script);
    fetchProducts();
    return () => { if(document.body.contains(script)) document.body.removeChild(script); };
  }, []);

  // --- ACTIONS ---
  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    // Auto clear handled by Toast component
  };
  const closeToast = () => setToast({ message: '', type: '' });

  const fetchProducts = async () => {
      setIsLoading(true);
      try {
          const res = await fetch(API_URL);
          const data = await res.json();
          if (Array.isArray(data)) setProducts(data);
      } catch (err) {
          console.error("Fetch error", err);
      } finally {
          setIsLoading(false);
      }
  };

  const handleInputChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });
  const handleConfigChange = (e) => setStickerConfig({ ...stickerConfig, [e.target.name]: parseInt(e.target.value) || 0 });

  const saveToDatabase = async () => {
    if (!formData.style || !formData.barcode) {
        showToast("Style No and Barcode are required!", "error");
        return;
    }
    
    setIsSaving(true); // Start animation
    
    const dataToSave = {
        ...formData,
        templateName: formData.templateName || `${formData.style} - ${formData.color}`
    };

    try {
        const res = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(dataToSave)
        });
        const result = await res.json();
        
        if (result.success) {
            await fetchProducts(); // Refresh list
            if (!formData.id) {
                // Keep ID for updates after creation
                setFormData(prev => ({ ...prev, id: result.id }));
            }
            showToast("Template saved successfully!");
        } else {
            showToast("Error saving: " + (result.error || "Unknown"), "error");
        }
    } catch (err) {
        showToast("Network error. Check connection.", "error");
    } finally {
        setIsSaving(false); // Stop animation
    }
  };
  
  const deleteTemplate = async (id) => {
      if(!window.confirm("Delete this template?")) return;
      try {
          await fetch(`${API_URL}?id=${id}`, { method: 'DELETE' });
          fetchProducts();
          showToast("Template deleted.");
      } catch (err) { showToast("Error deleting.", "error"); }
  };
  
  const clearForm = () => {
    setFormData({ 
        id: '', templateName: '', style: '', size: '', color: '', price: '', 
        sellPrice: '', offerPrice: '', discount: '', barcode: '', index: '', batchSizeMode: 'NONE' 
    });
    setQuickLoadTerm('');
  }

  const loadTemplate = (product) => {
    setFormData({
        id: product.id || '',
        templateName: product.templateName || '',
        style: product.style || '',
        size: product.size || '',
        color: product.color || '',
        price: product.price || '',
        sellPrice: product.sellPrice || '',
        offerPrice: product.offerPrice || '',
        discount: product.discount || '',
        index: product.index || '',
        barcode: product.barcode || '',
        batchSizeMode: product.batchSizeMode || 'NONE'
    });
    setQuickLoadTerm(product.templateName || product.style);
    setShowQuickLoadDropdown(false);
    setActiveTab('designer');
  };

  const addToQueue = (product) => {
    const baseData = product || { ...formData };
    if (!baseData.style) return;

    // Use specific batch mode if provided (from template), else use current form state
    const mode = product ? (product.batchSizeMode || 'NONE') : formData.batchSizeMode;

    if (mode && mode !== 'NONE') {
        const sizes = SIZE_SETS[mode];
        if (sizes) {
            const newItems = sizes.map(size => ({ ...baseData, size: size }));
            setPrintQueue([...printQueue, ...newItems]);
            showToast(`Added ${sizes.length} stickers (${mode})`);
        }
    } else {
        setPrintQueue([...printQueue, baseData]);
        showToast("Added 1 sticker");
    }
  };

  const removeFromQueue = (index) => {
    const newQueue = [...printQueue];
    newQueue.splice(index, 1);
    setPrintQueue(newQueue);
  };

  const quickLoadFiltered = products.filter(p => 
      (p.templateName && p.templateName.toLowerCase().includes(quickLoadTerm.toLowerCase())) ||
      (p.style && p.style.toLowerCase().includes(quickLoadTerm.toLowerCase()))
  );
  
  const filteredProducts = products.filter(p => 
    (p.templateName && p.templateName.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (p.style && p.style.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (p.barcode && p.barcode.includes(searchTerm))
  );

  // --- STICKER RENDERER ---
  const Sticker = ({ data, width, height }) => (
    <div style={{ width: `${width}mm`, height: `${height}mm` }} className="bg-white border border-gray-200 flex flex-col items-center justify-between overflow-hidden relative shadow-sm print:shadow-none print:border-none box-border p-2">
      {data.index && (
          <div className="absolute top-1 right-1 w-6 h-6 rounded-full border-2 border-slate-900 flex items-center justify-center text-xs font-extrabold bg-white z-10 text-slate-900">
              {data.index}
          </div>
      )}

      <div className="w-full flex flex-col gap-0.5 text-center mt-2">
        <div className="flex flex-col border-b border-gray-100 pb-1 mb-1 relative">
            <span className="text-[7px] text-gray-500 uppercase tracking-widest">Style No</span>
            <span className="text-[10px] font-bold text-slate-800 uppercase leading-tight px-4">{data.style || '---'}</span>
        </div>
        
        {/* Conditional Color Logic */}
        <div className="flex w-full text-center mb-1">
           <div className={`${data.color ? 'w-1/2 border-r border-gray-100' : 'w-full'}`}>
              <span className="text-[7px] text-gray-500 block">Size</span>
              <span className="text-[9px] font-semibold text-slate-800">{data.size || '-'}</span>
           </div>
           {data.color && (
             <div className="w-1/2">
                <span className="text-[7px] text-gray-500 block">Color</span>
                <span className="text-[9px] font-semibold text-slate-800">{data.color}</span>
             </div>
           )}
        </div>

        <div className="flex flex-col gap-0.5 mt-1 border-t border-gray-100 pt-1">
            <div className="flex justify-center items-baseline gap-1">
                <span className="text-[7px] text-gray-500">MRP:</span>
                <span className={`font-bold text-slate-900 ${data.sellPrice || data.offerPrice ? 'line-through text-gray-400 text-[9px]' : 'text-sm'}`}>
                    ₹{data.price || '0.00'}
                </span>
            </div>
            {data.sellPrice && (parseFloat(data.sellPrice) > 0) && (
                <div className="flex justify-center items-baseline gap-1">
                    <span className="text-[7px] text-gray-500">Sell Rate:</span>
                    <span className={`font-bold text-slate-900 ${data.offerPrice && parseFloat(data.offerPrice) > 0 ? 'line-through text-gray-400 text-[9px]' : 'text-[10px]'}`}>
                        ₹{data.sellPrice}
                    </span>
                </div>
            )}
            {data.offerPrice && (parseFloat(data.offerPrice) > 0) ? (
                <div className="flex justify-center items-baseline gap-1">
                    <span className="text-[7px] text-gray-500">Offer Rate:</span>
                    <span className="text-[11px] font-extrabold text-slate-900">₹{data.offerPrice}</span>
                </div>
            ) : (
                data.discount && (
                    <div className="flex justify-center items-baseline gap-1">
                        <span className="text-[7px] text-gray-500">Discount:</span>
                        <span className="text-[10px] font-bold text-slate-900">{data.discount}% Off</span>
                    </div>
                )
            )}
        </div>
      </div>
      <div className="w-full flex-1 flex items-end justify-center pt-1 min-h-[30px]">
        {libLoaded ? (
          <Barcode value={data.barcode || '000000'} className="w-full h-full max-h-[35px]" options={{ height: 25, fontSize: 9, displayValue: true, margin: 0 }} />
        ) : <div className="text-[6px]">Loading...</div>}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans print:bg-white">
      <Toast message={toast.message} type={toast.type} onClose={closeToast} />

      <nav className="bg-[#1a4742] text-white p-4 shadow-md print:hidden">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Tag className="w-6 h-6 text-yellow-400" />
            <h1 className="text-xl font-bold tracking-wide">LabelMaster <span className="text-yellow-400 font-light">Pro</span></h1>
          </div>
          <div className="flex items-center gap-2 bg-[#143834] p-1 rounded-lg">
             <button onClick={() => setActiveTab('designer')} className={`flex items-center gap-2 px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${activeTab === 'designer' ? 'bg-white text-[#1a4742]' : 'text-gray-300 hover:text-white'}`}>
                <Edit3 className="w-4 h-4"/> Designer
             </button>
             <button onClick={() => setActiveTab('templates')} className={`flex items-center gap-2 px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${activeTab === 'templates' ? 'bg-white text-[#1a4742]' : 'text-gray-300 hover:text-white'}`}>
                <Database className="w-4 h-4"/> Templates
             </button>
          </div>
          <div className="flex gap-4">
             <button onClick={() => setIsPrintMode(!isPrintMode)} className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${isPrintMode ? 'bg-yellow-400 text-[#1a4742]' : 'bg-[#2a5e58] hover:bg-[#346b65]'}`}>
               <Layout className="w-4 h-4" /> {isPrintMode ? "Back to Edit" : "Preview Layout"}
             </button>
             <button onClick={() => window.print()} className="flex items-center gap-2 px-4 py-2 bg-white text-[#1a4742] rounded-lg text-sm font-bold hover:bg-gray-100 transition-colors">
               <Printer className="w-4 h-4" /> Print Batch
             </button>
          </div>
        </div>
      </nav>

      <main className={`max-w-7xl mx-auto p-6 ${isPrintMode ? 'hidden' : 'block'} print:hidden`}>
        {activeTab === 'designer' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-4 space-y-6">
            
            {/* Dimensions */}
            <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
               <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                 <Settings className="w-3 h-3" /> Label Dimensions (mm)
               </h3>
               <div className="grid grid-cols-2 gap-4">
                  <div><label className="block text-xs text-gray-500 mb-1">Width (mm)</label><input type="number" name="width" value={stickerConfig.width} onChange={handleConfigChange} className="w-full border p-1 rounded text-sm" /></div>
                  <div><label className="block text-xs text-gray-500 mb-1">Height (mm)</label><input type="number" name="height" value={stickerConfig.height} onChange={handleConfigChange} className="w-full border p-1 rounded text-sm" /></div>
               </div>
            </div>

            {/* FORM */}
            <div className={`bg-white p-6 rounded-xl shadow-sm border-2 ${formData.id ? 'border-yellow-400' : 'border-slate-200'}`}>
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-bold text-[#1a4742] flex items-center gap-2">
                  <Edit3 className="w-5 h-5" /> {formData.id ? 'Edit Template' : 'Designer'}
                </h2>
                <button onClick={clearForm} className="text-xs text-red-500 hover:underline flex items-center gap-1">
                    <RefreshCw className="w-3 h-3"/> New
                </button>
              </div>
              
              <div className="space-y-3">
                
                {/* 1. Quick Load (Typeahead) */}
                <div className="relative mb-4 z-20">
                    <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Load Saved Template</label>
                    <div className="relative">
                        <Search className="absolute left-2 top-2.5 w-4 h-4 text-gray-400" />
                        <input 
                            className="w-full pl-8 pr-8 py-2 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-[#1a4742]"
                            placeholder="Type to search..."
                            value={quickLoadTerm}
                            onChange={(e) => {
                                setQuickLoadTerm(e.target.value);
                                setShowQuickLoadDropdown(true);
                            }}
                            onFocus={() => setShowQuickLoadDropdown(true)}
                        />
                        {quickLoadTerm && (
                            <button onClick={() => { setQuickLoadTerm(''); setShowQuickLoadDropdown(false); }} className="absolute right-2 top-2.5 text-gray-400 hover:text-red-500">
                                <Trash2 className="w-4 h-4" />
                            </button>
                        )}
                    </div>
                    {/* Dropdown */}
                    {showQuickLoadDropdown && quickLoadTerm && (
                        <div className="absolute top-full left-0 right-0 bg-white border border-gray-200 shadow-xl rounded-b-lg max-h-48 overflow-y-auto mt-1">
                            {quickLoadFiltered.length === 0 ? (
                                <div className="p-2 text-xs text-gray-400">No results found</div>
                            ) : (
                                quickLoadFiltered.map(p => (
                                    <div 
                                        key={p.id} 
                                        onClick={() => loadTemplate(p)}
                                        className="p-2 hover:bg-blue-50 cursor-pointer border-b border-gray-50 last:border-0"
                                    >
                                        <div className="font-bold text-xs text-[#1a4742]">{p.templateName}</div>
                                        <div className="text-[10px] text-gray-500">{p.style}</div>
                                    </div>
                                ))
                            )}
                        </div>
                    )}
                </div>

                <div className="bg-yellow-50 p-3 rounded-lg border border-yellow-100 mb-4">
                    <label className="block text-xs font-bold text-yellow-800 mb-1">TEMPLATE NAME</label>
                    <input name="templateName" value={formData.templateName} onChange={handleInputChange} placeholder="e.g. Diwali Sale Red Tag" className="w-full border border-yellow-300 rounded p-2 text-sm focus:ring-2 focus:ring-yellow-400 outline-none bg-white" />
                </div>
                
                <div className="grid grid-cols-2 gap-3">
                    <div className="col-span-1">
                         <label className="block text-xs font-semibold text-gray-500 mb-1">STYLE NO</label>
                         <input name="style" value={formData.style} onChange={handleInputChange} placeholder="e.g. HC-SR-001" className="w-full border border-gray-300 rounded p-2 text-sm focus:ring-2 focus:ring-[#1a4742] outline-none uppercase" />
                    </div>
                    <div className="col-span-1">
                        <label className="block text-xs font-semibold text-gray-500 mb-1">INDEX NO</label>
                        <input name="index" value={formData.index} onChange={handleInputChange} placeholder="1, 2..." className="w-full border border-gray-300 rounded p-2 text-sm focus:ring-2 focus:ring-[#1a4742] outline-none font-bold" />
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1">SIZE</label>
                    <input name="size" value={formData.size} onChange={handleInputChange} placeholder="e.g. M" className="w-full border border-gray-300 rounded p-2 text-sm focus:ring-2 focus:ring-[#1a4742] outline-none" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1">COLOR</label>
                    <input name="color" value={formData.color} onChange={handleInputChange} placeholder="Optional" className="w-full border border-gray-300 rounded p-2 text-sm focus:ring-2 focus:ring-[#1a4742] outline-none" />
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-gray-100">
                    <div><label className="block text-xs font-semibold text-gray-500 mb-1">MRP (₹)</label><input name="price" value={formData.price} onChange={handleInputChange} placeholder="4999" className="w-full border border-gray-300 rounded p-2 text-sm focus:ring-2 focus:ring-[#1a4742] outline-none" /></div>
                    <div><label className="block text-xs font-semibold text-gray-500 mb-1">SELL RATE (₹)</label><input name="sellPrice" value={formData.sellPrice} onChange={handleInputChange} placeholder="4500" className="w-full border border-gray-300 rounded p-2 text-sm focus:ring-2 focus:ring-[#1a4742] outline-none" /></div>
                    <div><label className="block text-xs font-semibold text-gray-500 mb-1">OFFER RATE (₹)</label><input name="offerPrice" value={formData.offerPrice} onChange={handleInputChange} placeholder="Optional" className="w-full border border-gray-300 rounded p-2 text-sm focus:ring-2 focus:ring-[#1a4742] outline-none" /></div>
                    <div><label className="block text-xs font-semibold text-gray-500 mb-1">DISCOUNT (%)</label><input name="discount" value={formData.discount} onChange={handleInputChange} placeholder="%" className="w-full border border-gray-300 rounded p-2 text-sm focus:ring-2 focus:ring-[#1a4742] outline-none" /></div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">BARCODE VALUE</label>
                  <input name="barcode" value={formData.barcode} onChange={handleInputChange} placeholder="8901234..." className="w-full border border-gray-300 rounded p-2 text-sm focus:ring-2 focus:ring-[#1a4742] outline-none font-mono" />
                </div>
                
                <div className="pt-2 mt-2 border-t border-gray-100">
                     <label className="block text-xs font-bold text-[#1a4742] mb-2 flex items-center gap-1"><Grid className="w-3 h-3" /> BATCH SIZE MODE (Saved with Template)</label>
                     <div className="flex gap-2 flex-wrap">
                        {Object.keys(SIZE_SETS).map(key => (
                            <button key={key} onClick={() => setFormData({...formData, batchSizeMode: key})} className={`px-2 py-1 text-xs rounded border transition-colors ${formData.batchSizeMode === key ? 'bg-[#1a4742] text-white border-[#1a4742]' : 'bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100'}`}>
                                {key}
                            </button>
                        ))}
                     </div>
                </div>

                <div className="grid grid-cols-2 gap-2 mt-4">
                    <button 
                        onClick={saveToDatabase} 
                        disabled={isSaving}
                        className="col-span-1 bg-white border border-[#1a4742] text-[#1a4742] py-2 rounded-lg hover:bg-gray-50 transition flex justify-center items-center gap-2 text-xs font-bold disabled:opacity-50"
                    >
                        {isSaving ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3 h-3" />} 
                        {isSaving ? 'Saving...' : (formData.id ? 'Update DB' : 'Save Template')}
                    </button>
                    <button onClick={() => addToQueue(null)} className="col-span-1 bg-[#1a4742] text-white py-2 rounded-lg hover:bg-[#143834] transition flex justify-center items-center gap-2 text-xs font-bold shadow-md hover:shadow-lg transform active:scale-95">
                        <Plus className="w-3 h-3" /> Add Batch
                    </button>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex flex-col items-center justify-center">
              <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-4">Live Preview</h3>
              <div className="border border-dashed border-gray-300 p-4 rounded bg-gray-50 flex items-center justify-center min-h-[150px] w-full">
                 <Sticker data={formData.style ? formData : { style: 'PREVIEW', size: 'M', color: 'Blue', price: '4999', sellPrice: '4500', discount: '10', index: '1' }} width={stickerConfig.width} height={stickerConfig.height} />
              </div>
            </div>
          </div>

          <div className="lg:col-span-8 space-y-6">
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden min-h-[600px] flex flex-col">
               <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-yellow-50">
                 <div className="flex items-center gap-3">
                    <h2 className="font-bold text-yellow-800 flex items-center gap-2"><FileText className="w-4 h-4" /> Print Queue</h2>
                    <span className="text-xs bg-yellow-200 text-yellow-800 px-2 py-0.5 rounded-full font-bold">{printQueue.length} stickers</span>
                 </div>
                 <button onClick={() => setPrintQueue([])} className="text-xs text-red-500 hover:text-red-700 underline">Clear All</button>
               </div>
               
               <div className="p-4 bg-gray-50 flex-1 overflow-y-auto">
                  {printQueue.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-gray-400">
                        <Layout className="w-12 h-12 mb-2 text-gray-200"/>
                        <p>Print queue is empty.</p>
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-4">
                        {printQueue.map((item, idx) => (
                            <div key={idx} className="relative group">
                            <Sticker data={item} width={stickerConfig.width} height={stickerConfig.height} />
                            <button onClick={() => removeFromQueue(idx)} className="absolute -top-2 -right-2 bg-red-500 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity shadow-sm z-10"><Trash2 className="w-3 h-3" /></button>
                            </div>
                        ))}
                   </div>
                  )}
               </div>
            </div>
          </div>
        </div>
        )}

        {/* TEMPLATE MANAGER (Simplified for brevity as designer has typeahead now) */}
        {activeTab === 'templates' && (
             <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden min-h-[80vh]">
               <div className="p-6 border-b border-gray-100 flex flex-col md:flex-row justify-between items-center bg-gray-50 gap-4">
                 <div className="flex items-center gap-2"><Database className="w-5 h-5 text-[#1a4742]"/><h2 className="font-bold text-[#1a4742] text-lg">Saved Templates</h2></div>
                 <div className="relative w-full md:w-96">
                    <Search className="w-4 h-4 absolute left-3 top-2.5 text-gray-400" />
                    <input type="text" placeholder="Search..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-[#1a4742]" />
                 </div>
               </div>
               <div className="overflow-x-auto">
                 <table className="w-full text-sm text-left">
                   <thead className="text-xs text-gray-500 bg-gray-50 uppercase border-b border-gray-200">
                     <tr><th className="px-6 py-4">Name</th><th className="px-6 py-4">Index</th><th className="px-6 py-4">Details</th><th className="px-6 py-4">Batch Mode</th><th className="px-6 py-4 text-right">Actions</th></tr>
                   </thead>
                   <tbody className="divide-y divide-gray-100">
                     {isLoading ? (<tr><td colSpan="5" className="text-center py-12">Loading...</td></tr>) : filteredProducts.map(p => (
                       <tr key={p.id} className="hover:bg-blue-50 transition-colors">
                         <td className="px-6 py-4 font-bold text-[#1a4742]">{p.templateName}</td>
                         <td className="px-6 py-4">{p.index && <span className="w-6 h-6 rounded-full border border-gray-300 text-xs font-bold bg-white inline-flex items-center justify-center">{p.index}</span>}</td>
                         <td className="px-6 py-4 text-gray-600"><div>{p.style}</div><div className="text-xs text-gray-400">{p.barcode}</div></td>
                         <td className="px-6 py-4"><span className="text-xs bg-gray-100 px-2 py-1 rounded">{p.batchSizeMode || 'NONE'}</span></td>
                         <td className="px-6 py-4 text-right">
                           <div className="flex justify-end gap-2">
                               <button onClick={() => loadTemplate(p)} className="text-blue-600 hover:text-blue-800 text-xs bg-blue-50 px-3 py-1.5 rounded">Load</button>
                               <button onClick={() => deleteTemplate(p.id)} className="text-red-500 hover:text-red-700 text-xs bg-red-50 px-3 py-1.5 rounded">Delete</button>
                           </div>
                         </td>
                       </tr>
                     ))}
                   </tbody>
                 </table>
               </div>
            </div>
        )}
      </main>

      {(isPrintMode || true) && (
        <div className={`print:block ${isPrintMode ? 'block' : 'hidden'} bg-white min-h-screen p-0`}>
           <div className="flex flex-wrap content-start mx-auto bg-white" style={{ width: '210mm', padding: '5mm' }}>
             {printQueue.map((item, idx) => (
               <div key={idx} className="box-border" style={{ padding: '1mm' }}>
                 <Sticker data={item} width={stickerConfig.width} height={stickerConfig.height} />
               </div>
             ))}
           </div>
        </div>
      )}
      <style>{`@media print { @page { margin: 5mm; size: A4; } body { background: white; -webkit-print-color-adjust: exact; } nav, aside, .print\\:hidden { display: none !important; } }`}</style>
    </div>
  );
}