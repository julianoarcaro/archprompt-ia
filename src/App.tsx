/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { 
  Camera, 
  Upload, 
  Sun, 
  MapPin, 
  Cloud, 
  Building2, 
  Users, 
  Sparkles, 
  CheckCircle2, 
  Loader2,
  Copy,
  RefreshCw,
  ChevronRight,
  LogOut,
  Image as ImageIcon
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ContextInfo, PromptResult } from './types';
import { generateArchitecturalPrompts } from './services/geminiService';
import { auth } from './firebase';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { Login } from './components/Login';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [archImage, setArchImage] = useState<string | null>(null);
  const [lightImage, setLightImage] = useState<string | null>(null);
  const [context, setContext] = useState<ContextInfo>({
    country: '',
    city: '',
    projectType: '',
    neighbors: '',
    climate: ''
  });
  const [results, setResults] = useState<PromptResult[]>([]);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [isDraggingArch, setIsDraggingArch] = useState(false);
  const [isDraggingLight, setIsDraggingLight] = useState(false);

  const [lockedMaterials, setLockedMaterials] = useState<string>('');

  const archInputRef = useRef<HTMLInputElement>(null);
  const lightInputRef = useRef<HTMLInputElement>(null);

  const processFile = (file: File, type: 'arch' | 'light') => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (type === 'arch') setArchImage(reader.result as string);
      else setLightImage(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>, type: 'arch' | 'light') => {
    const file = e.target.files?.[0];
    if (file) processFile(file, type);
  };

  const handleDragOver = (e: React.DragEvent, type: 'arch' | 'light') => {
    e.preventDefault();
    if (type === 'arch') setIsDraggingArch(true);
    else setIsDraggingLight(true);
  };

  const handleDragLeave = (e: React.DragEvent, type: 'arch' | 'light') => {
    e.preventDefault();
    if (type === 'arch') setIsDraggingArch(false);
    else setIsDraggingLight(false);
  };

  const handleDrop = (e: React.DragEvent, type: 'arch' | 'light') => {
    e.preventDefault();
    if (type === 'arch') setIsDraggingArch(false);
    else setIsDraggingLight(false);

    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      processFile(file, type);
    }
  };

  const handleSubmit = async () => {
    if (!archImage || !lightImage) return;
    setLoading(true);
    try {
      const data = await generateArchitecturalPrompts(archImage, lightImage, context);
      setResults(data.prompts);
      if (data.lockedMaterials) {
        setLockedMaterials(data.lockedMaterials);
        setContext(prev => ({ ...prev, lockedMaterials: data.lockedMaterials }));
      }
      setStep(3);
    } catch (error) {
      console.error('Error generating prompts:', error);
      alert('Ocorreu um erro ao gerar os prompts. Por favor, tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const resetAll = () => {
    setStep(1);
    setArchImage(null);
    setLightImage(null);
    setResults([]);
    setLockedMaterials('');
    setContext({
      country: '',
      city: '',
      projectType: '',
      neighbors: '',
      climate: '',
      lockedMaterials: ''
    });
  };

  const continueProject = () => {
    setStep(1);
    // Removemos os prints para o usuário subir as novas cenas,
    // mas MANTEREMOS os textos do contexto e os lockedMaterials.
    setArchImage(null);
    setLightImage(null);
    setResults([]);
  };

  const handleLogout = () => {
    signOut(auth);
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#0A0A0B] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-orange-500" />
      </div>
    );
  }

  if (!user) {
    return <Login onLogin={() => setUser(auth.currentUser)} />;
  }

  return (
    <div className="min-h-screen bg-[#0A0A0B] text-slate-200 font-sans selection:bg-orange-500/30">
      {/* Header */}
      <header className="border-b border-white/5 bg-black/40 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-orange-500 rounded-lg flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-black" />
            </div>
            <h1 className="font-bold text-xl tracking-tight text-white">ArchPrompt <span className="text-orange-500">AI</span></h1>
          </div>
          <div className="flex items-center gap-4 text-xs font-mono text-slate-500 uppercase tracking-widest">
            <span className="hidden sm:inline-block">{user.email}</span>
            <button
              onClick={handleLogout}
              className="p-2 hover:text-white transition-colors flex items-center gap-2"
              title="Sair"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline-block">Sair</span>
            </button>
            <span className="flex items-center gap-2 ml-4">
              <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
              System Online
            </span>
            <span className="hidden sm:block">v1.0.4</span>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-12">
        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div 
              key="step1"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-12"
            >
              <div className="space-y-4">
                <h2 className="text-4xl font-bold text-white tracking-tight">
                  {lockedMaterials ? 'Continuação do Projeto' : 'Início do Processo'}
                </h2>
                <p className="text-slate-400 max-w-2xl">
                  {lockedMaterials 
                    ? 'Suba uma nova cena (print) e referência de luz. O sistema irá reaproveitar o "DNA de Materiais" gerado na cena anterior para manter a consistência visual do seu projeto.'
                    : 'Para gerar prompts hiper-realistas, precisamos analisar sua cena e entender o contexto do projeto.'}
                </p>
                {lockedMaterials && (
                  <div className="inline-flex items-center gap-2 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 px-4 py-2 rounded-lg text-sm">
                    <CheckCircle2 className="w-4 h-4" />
                    DNA de Materiais travado na sessão anterior
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Arch Print Upload */}
                <div className="space-y-4">
                  <label className="text-sm font-medium text-slate-300 flex items-center gap-2">
                    <ImageIcon className="w-4 h-4 text-orange-500" />
                    1. Print da Cena (Arquitetura e Materiais)
                  </label>
                  <div 
                    onClick={() => archInputRef.current?.click()}
                    onDragOver={(e) => handleDragOver(e, 'arch')}
                    onDragLeave={(e) => handleDragLeave(e, 'arch')}
                    onDrop={(e) => handleDrop(e, 'arch')}
                    className={`aspect-video rounded-2xl border-2 border-dashed transition-all cursor-pointer flex flex-col items-center justify-center gap-4 group
                      ${archImage ? 'border-orange-500/50 bg-orange-500/5' : 'border-white/10 hover:border-white/20 bg-white/5'}
                      ${isDraggingArch ? 'border-orange-500 bg-orange-500/10 scale-[1.02]' : ''}`}
                  >
                    {archImage ? (
                      <img src={archImage} alt="Arch Preview" className="w-full h-full object-cover rounded-xl" referrerPolicy="no-referrer" />
                    ) : (
                      <>
                        <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center group-hover:scale-110 transition-transform">
                          <Upload className="w-6 h-6 text-slate-400" />
                        </div>
                        <p className="text-sm text-slate-500">Clique para enviar o print da cena</p>
                      </>
                    )}
                    <input type="file" ref={archInputRef} className="hidden" onChange={(e) => handleImageUpload(e, 'arch')} accept="image/*" />
                  </div>
                </div>

                {/* Lighting Ref Upload */}
                <div className="space-y-4">
                  <label className="text-sm font-medium text-slate-300 flex items-center gap-2">
                    <Sun className="w-4 h-4 text-orange-500" />
                    2. Referência de Iluminação
                  </label>
                  <div 
                    onClick={() => lightInputRef.current?.click()}
                    onDragOver={(e) => handleDragOver(e, 'light')}
                    onDragLeave={(e) => handleDragLeave(e, 'light')}
                    onDrop={(e) => handleDrop(e, 'light')}
                    className={`aspect-video rounded-2xl border-2 border-dashed transition-all cursor-pointer flex flex-col items-center justify-center gap-4 group
                      ${lightImage ? 'border-orange-500/50 bg-orange-500/5' : 'border-white/10 hover:border-white/20 bg-white/5'}
                      ${isDraggingLight ? 'border-orange-500 bg-orange-500/10 scale-[1.02]' : ''}`}
                  >
                    {lightImage ? (
                      <img src={lightImage} alt="Light Preview" className="w-full h-full object-cover rounded-xl" referrerPolicy="no-referrer" />
                    ) : (
                      <>
                        <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center group-hover:scale-110 transition-transform">
                          <Upload className="w-6 h-6 text-slate-400" />
                        </div>
                        <p className="text-sm text-slate-500">Clique para enviar a referência de luz</p>
                      </>
                    )}
                    <input type="file" ref={lightInputRef} className="hidden" onChange={(e) => handleImageUpload(e, 'light')} accept="image/*" />
                  </div>
                </div>
              </div>

              {/* Context Form */}
              <div className="bg-white/5 rounded-3xl p-8 border border-white/10 space-y-8">
                <div className="flex items-center gap-3">
                  <MapPin className="w-5 h-5 text-orange-500" />
                  <h3 className="text-lg font-semibold text-white">Informações do Contexto</h3>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  <div className="space-y-2">
                    <label className="text-xs font-mono text-slate-500 uppercase">País</label>
                    <input 
                      type="text" 
                      placeholder="Ex: Brasil"
                      className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-orange-500/50 transition-colors"
                      value={context.country}
                      onChange={e => setContext({...context, country: e.target.value})}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-mono text-slate-500 uppercase">Cidade / Região</label>
                    <input 
                      type="text" 
                      placeholder="Ex: São Paulo"
                      className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-orange-500/50 transition-colors"
                      value={context.city}
                      onChange={e => setContext({...context, city: e.target.value})}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-mono text-slate-500 uppercase">Tipo de Projeto</label>
                    <input 
                      type="text" 
                      placeholder="Ex: Residencial de Luxo"
                      className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-orange-500/50 transition-colors"
                      value={context.projectType}
                      onChange={e => setContext({...context, projectType: e.target.value})}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-mono text-slate-500 uppercase">Vizinhos</label>
                    <input 
                      type="text" 
                      placeholder="Ex: Casas modernas, área arborizada"
                      className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-orange-500/50 transition-colors"
                      value={context.neighbors}
                      onChange={e => setContext({...context, neighbors: e.target.value})}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-mono text-slate-500 uppercase">Clima Predominante</label>
                    <input 
                      type="text" 
                      placeholder="Ex: Ensolarado, Tropical"
                      className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-orange-500/50 transition-colors"
                      value={context.climate}
                      onChange={e => setContext({...context, climate: e.target.value})}
                    />
                  </div>
                </div>

                <div className="pt-4">
                  <button 
                    disabled={!archImage || !lightImage || !context.country || loading}
                    onClick={handleSubmit}
                    className="w-full bg-orange-500 hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed text-black font-bold py-4 rounded-2xl flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        Iniciando Agentes...
                      </>
                    ) : (
                      <>
                        Iniciar Análise
                        <ChevronRight className="w-5 h-5" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div 
              key="step3"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-12"
            >
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div className="space-y-4">
                  <div className="flex items-center gap-4">
                    {archImage && (
                      <div className="w-16 h-16 rounded-xl overflow-hidden border border-white/10 shadow-2xl ring-2 ring-orange-500/20">
                        <img src={archImage} alt="Referência" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      </div>
                    )}
                    <div className="space-y-1">
                      <h2 className="text-4xl font-bold text-white tracking-tight">Prompts Gerados</h2>
                      <p className="text-slate-400">4 variações hiper-detalhadas prontas para uso.</p>
                    </div>
                  </div>
                </div>
                <div className="flex bg-white/5 p-1 rounded-xl border border-white/5">
                  <button 
                    onClick={resetAll}
                    className="flex items-center gap-2 text-sm font-medium text-slate-400 hover:text-white transition-all px-4 py-2 rounded-lg hover:bg-white/10"
                  >
                    <RefreshCw className="w-4 h-4" />
                    Novo Projeto
                  </button>
                  <button 
                    onClick={continueProject}
                    className="flex items-center gap-2 text-sm font-medium text-white transition-all px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 shadow-lg shadow-orange-500/20"
                  >
                    Continuação do Projeto
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-8">
                {results.map((res, idx) => (
                  <motion.div 
                    key={idx}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.1 }}
                    className="bg-white/5 border border-white/10 rounded-3xl overflow-hidden group"
                  >
                    <div className="p-6 border-b border-white/10 flex items-center justify-between bg-white/[0.02]">
                      <div className="flex items-center gap-3">
                        <span className="w-8 h-8 rounded-full bg-orange-500/10 text-orange-500 flex items-center justify-center font-mono text-sm font-bold">
                          0{idx + 1}
                        </span>
                        <h4 className="text-lg font-bold text-white uppercase tracking-wider">{res.title}</h4>
                      </div>
                      <button 
                        onClick={() => copyToClipboard(`PROMPT:\n${res.prompt}\n\nNEGATIVE PROMPT:\n${res.negativePrompt}`, idx)}
                        className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 transition-colors text-xs font-medium"
                      >
                        {copiedIndex === idx ? (
                          <CheckCircle2 className="w-4 h-4 text-green-500" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                        {copiedIndex === idx ? 'Copiado!' : 'Copiar Prompt'}
                      </button>
                    </div>
                    <div className="p-8 space-y-6">
                      <div className="space-y-3">
                        <label className="text-[10px] font-mono text-slate-500 uppercase tracking-[0.2em]">Prompt Principal</label>
                        <p className="text-slate-300 leading-relaxed text-sm font-light">
                          {res.prompt}
                        </p>
                      </div>
                      <div className="space-y-3 pt-6 border-t border-white/5">
                        <label className="text-[10px] font-mono text-red-500/70 uppercase tracking-[0.2em]">Negative Prompt</label>
                        <p className="text-slate-500 text-xs italic">
                          {res.negativePrompt}
                        </p>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Loading Overlay */}
      <AnimatePresence>
        {loading && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-2xl flex flex-col items-center justify-center p-6"
          >
            <div className="max-w-md w-full space-y-12 text-center">
              <div className="relative">
                <div className="absolute inset-0 bg-orange-500/20 blur-[100px] rounded-full" />
                <Loader2 className="w-20 h-20 text-orange-500 animate-spin mx-auto relative z-10" />
              </div>
              
              <div className="space-y-4">
                <h3 className="text-2xl font-bold text-white">Processando Agentes</h3>
                <p className="text-slate-400 text-sm">
                  Nossos 7 agentes especializados estão analisando cada detalhe da sua cena para garantir o máximo realismo.
                </p>
              </div>

              <div className="space-y-3 text-left">
                {[
                  'Analista de Cena extraindo volumetria...',
                  'Diretor de Arte definindo narrativa estética...',
                  'Especialista em Materiais refinando texturas PBR...',
                  'Especialista em Fotografia ajustando exposição...',
                  'Especialista em Iluminação aplicando referências...',
                  'Especialista em Pós-Produção finalizando cores...',
                  'Consolidador unificando prompts finais...'
                ].map((text, i) => (
                  <motion.div 
                    key={i}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.8 }}
                    className="flex items-center gap-3 text-xs font-mono"
                  >
                    <div className="w-1 h-1 rounded-full bg-orange-500" />
                    <span className="text-slate-500">{text}</span>
                  </motion.div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
