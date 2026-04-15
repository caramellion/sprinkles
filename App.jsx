import React, { useState, useEffect, memo } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInWithCustomToken, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, doc, setDoc, getDoc, collection, onSnapshot, query, deleteDoc, updateDoc } from 'firebase/firestore';
import { 
  Heart, 
  Droplets, 
  Calendar, 
  Edit3, 
  Flower2, 
  CheckCircle2, 
  Plus, 
  Trash2,
  Sparkles,
  Play,
  Pause,
  RotateCcw,
  Brain,
  Moon,
  Sun,
  User,
  Zap,
  Smile,
  Frown,
  Meh,
  Star,
  Info,
  Settings2,
  Clock
} from 'lucide-react';

// --- Firebase Configuration ---
const firebaseConfig = JSON.parse(__firebase_config);
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = typeof __app_id !== 'undefined' ? __app_id : 'wonyoungism-planner';

// --- STABLE INPUT COMPONENTS ---
const DiarySection = memo(({ onAddNote }) => {
  const [localText, setLocalText] = useState('');
  const handleSubmit = (e) => {
    e.preventDefault();
    if (!localText.trim()) return;
    onAddNote(localText);
    setLocalText('');
  };
  return (
    <form onSubmit={handleSubmit} className="p-4 bg-white/80 backdrop-blur-sm border border-pink-100 rounded-3xl shadow-sm mb-6">
      <textarea 
        value={localText}
        onChange={(e) => setLocalText(e.target.value)}
        placeholder="Record your thoughts, Princess..." 
        className="w-full min-h-[120px] bg-pink-50/30 border-none rounded-2xl p-4 text-sm focus:ring-2 focus:ring-pink-200 resize-none outline-none text-[#8e6d73]" 
      />
      <button type="submit" className="mt-3 w-full bg-gradient-to-r from-pink-300 to-pink-400 text-white py-3 rounded-2xl shadow-md font-medium active:scale-95 transition-all flex items-center justify-center gap-2">
        <Plus size={18} /> Save Entry
      </button>
    </form>
  );
});

const App = () => {
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState('home');
  const [waterCount, setWaterCount] = useState(0);
  const [waterGoal, setWaterGoal] = useState(8);
  const [notes, setNotes] = useState([]);
  const [currentMood, setCurrentMood] = useState(null);
  const [glowUpTasks, setGlowUpTasks] = useState([
    { id: '1', text: 'Morning Skincare', completed: false, time: '08:00' },
    { id: '2', text: 'Vitamins', completed: false, time: '08:30' },
    { id: '3', text: 'Double Cleanse', completed: false, time: '21:00' }
  ]);
  const [newTaskInput, setNewTaskInput] = useState('');
  const [newTaskTime, setNewTaskTime] = useState('09:00');

  // Pomodoro State
  const [focusTime, setFocusTime] = useState(25);
  const [breakTime, setBreakTime] = useState(5);
  const [timerMinutes, setTimerMinutes] = useState(25);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [isActive, setIsActive] = useState(false);
  const [isBreak, setIsBreak] = useState(false);
  const [showTimerSettings, setShowTimerSettings] = useState(false);

  // Pilates State
  const [activeWorkout, setActiveWorkout] = useState(null);

  const pilatesExercises = [
    { name: "Swan Dive", focus: "Posture", duration: 1, instructions: "Lie on your stomach, hands under shoulders. Inhale to lift chest, keeping neck long. Exhale to rock forward, lifting legs." },
    { name: "The Hundred", focus: "Core", duration: 2, instructions: "Lie on back, legs at 45 deg. Curl head/shoulders up. Pump arms up and down rapidly while breathing 5 counts in, 5 counts out." },
    { name: "Shoulder Bridge", focus: "Glutes", duration: 3, instructions: "Lie on back, knees bent. Lift hips to create a straight line from knees to shoulders. Keep core tight and glutes engaged." },
    { name: "Single Leg Stretch", focus: "ABS", duration: 2, instructions: "Curl upper body up. Pull one knee to chest while extending the other leg straight out. Switch legs quickly with control." }
  ];

  const moods = [
    { icon: <Frown size={20} />, label: 'Sad', color: 'text-blue-400' },
    { icon: <Meh size={20} />, label: 'Okay', color: 'text-gray-400' },
    { icon: <Smile size={20} />, label: 'Happy', color: 'text-pink-400' },
    { icon: <Star size={20} />, label: 'Glowing', color: 'text-yellow-400' },
  ];

  // --- Auth Effect ---
  useEffect(() => {
    const initAuth = async () => {
      if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
        await signInWithCustomToken(auth, __initial_auth_token);
      } else {
        await signInAnonymously(auth);
      }
    };
    initAuth();
    const unsubscribe = onAuthStateChanged(auth, setUser);
    return () => unsubscribe();
  }, []);

  // --- Firestore Data Fetching ---
  useEffect(() => {
    if (!user) return;
    const notesQuery = collection(db, 'artifacts', appId, 'users', user.uid, 'notes');
    const settingsDoc = doc(db, 'artifacts', appId, 'users', user.uid, 'settings', 'daily');

    const unsubNotes = onSnapshot(notesQuery, (snapshot) => {
      setNotes(snapshot.docs.map(d => ({ id: d.id, ...d.data() })).sort((a,b) => b.timestamp - a.timestamp));
    }, (err) => console.error(err));

    const unsubSettings = onSnapshot(settingsDoc, (doc) => {
      if (doc.exists()) {
        const data = doc.data();
        setWaterCount(data.waterCount || 0);
        setWaterGoal(data.waterGoal || 8);
        setCurrentMood(data.currentMood || null);
        if (data.glowUpTasks) {
            // Sort tasks by time string
            const sorted = [...data.glowUpTasks].sort((a, b) => (a.time || "").localeCompare(b.time || ""));
            setGlowUpTasks(sorted);
        }
        if (data.focusTime) setFocusTime(data.focusTime);
        if (data.breakTime) setBreakTime(data.breakTime);
      }
    }, (err) => console.error(err));

    return () => { unsubNotes(); unsubSettings(); };
  }, [user]);

  const updateSettings = async (updates) => {
    if (!user) return;
    const settingsRef = doc(db, 'artifacts', appId, 'users', user.uid, 'settings', 'daily');
    await setDoc(settingsRef, updates, { merge: true });
  };

  const handleAddNote = async (text) => {
    if (!user) return;
    const noteRef = doc(collection(db, 'artifacts', appId, 'users', user.uid, 'notes'));
    await setDoc(noteRef, { text, date: new Date().toLocaleDateString(), timestamp: Date.now() });
  };

  const handleDeleteNote = async (id) => {
    if (!user) return;
    await deleteDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'notes', id));
  };

  // --- Daily Plan Logic ---
  const toggleGlowUp = (id) => {
    const updated = glowUpTasks.map(t => t.id === id ? { ...t, completed: !t.completed } : t);
    setGlowUpTasks(updated);
    updateSettings({ glowUpTasks: updated });
  };

  const addNewGlowUpTask = () => {
    if (!newTaskInput.trim()) return;
    const newTask = { 
      id: Date.now().toString(), 
      text: newTaskInput, 
      completed: false, 
      time: newTaskTime 
    };
    const updated = [...glowUpTasks, newTask].sort((a, b) => a.time.localeCompare(b.time));
    setGlowUpTasks(updated);
    updateSettings({ glowUpTasks: updated });
    setNewTaskInput('');
  };

  const removeGlowUpTask = (id) => {
    const updated = glowUpTasks.filter(t => t.id !== id);
    setGlowUpTasks(updated);
    updateSettings({ glowUpTasks: updated });
  };

  // --- Timer Logic ---
  const startPilates = (exercise) => {
    setActiveWorkout(exercise);
    setActiveTab('study');
    setTimerMinutes(exercise.duration);
    setTimerSeconds(0);
    setIsActive(true);
    setIsBreak(false);
  };

  useEffect(() => {
    let interval = null;
    if (isActive) {
      interval = setInterval(() => {
        setTimerSeconds(s => {
          if (s > 0) return s - 1;
          setTimerMinutes(m => {
            if (m === 0) {
              setIsActive(false);
              if (!isBreak && !activeWorkout) {
                setIsBreak(true);
                setTimerMinutes(breakTime);
              } else if (isBreak) {
                setIsBreak(false);
                setTimerMinutes(focusTime);
              }
              return 0;
            }
            return m - 1;
          });
          return 59;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isActive, isBreak, activeWorkout, focusTime, breakTime]);

  const resetTimer = () => {
    setIsActive(false);
    setActiveWorkout(null);
    setTimerMinutes(isBreak ? breakTime : focusTime);
    setTimerSeconds(0);
  };

  const applyTimerSettings = (f, b) => {
    setFocusTime(f);
    setBreakTime(b);
    if (!isActive) setTimerMinutes(f);
    updateSettings({ focusTime: f, breakTime: b });
    setShowTimerSettings(false);
  };

  const glowUpCount = glowUpTasks.filter(t => t.completed).length;
  const isHydrated = waterCount >= waterGoal;

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#fffaff] to-[#fef2f2] text-[#8e6d73] font-sans pb-36 transition-colors duration-500">
      <header className="p-8 text-center relative">
        <div className="absolute top-4 right-6 opacity-30 flex flex-col items-end">
           <User size={14} />
           <span className="text-[8px] font-bold uppercase truncate max-w-[80px]">{user?.uid || 'Guest'}</span>
        </div>
        <h1 className="text-3xl font-serif italic text-pink-400 flex items-center justify-center gap-2 drop-shadow-sm">
          <Sparkles size={24} /> Wonyoungism <Sparkles size={24} />
        </h1>
        <p className="text-[10px] tracking-[0.4em] uppercase mt-2 opacity-60 font-bold">Excellence & Elegance</p>
      </header>

      <main className="max-w-md mx-auto px-6">
        {activeTab === 'home' && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
            {/* Mood Tracker */}
            <div className="bg-white/90 border border-pink-100 rounded-[2rem] p-6 shadow-sm">
              <h2 className="text-sm font-medium flex items-center gap-2 mb-4 opacity-70 italic">How are we feeling today, Princess?</h2>
              <div className="flex justify-between px-2">
                {moods.map((m, i) => (
                  <button key={i} onClick={() => updateSettings({ currentMood: m.label })} className={`flex flex-col items-center gap-1 transition-all ${currentMood === m.label ? 'scale-125' : 'opacity-40 grayscale'}`}>
                    <div className={`${m.color}`}>{m.icon}</div>
                    <span className="text-[10px] font-bold uppercase tracking-tighter">{m.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Hydration */}
            <div className={`bg-white/90 border border-pink-100 rounded-[2rem] p-6 shadow-sm transition-all duration-500 ${isHydrated ? 'ring-2 ring-blue-300' : ''}`}>
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-lg font-medium flex items-center gap-2"><Droplets size={18} className="text-blue-300" /> Hydration</h2>
                <input type="number" value={waterGoal} onChange={(e) => updateSettings({ waterGoal: Math.max(1, parseInt(e.target.value) || 1) })} className="w-12 bg-pink-50 rounded-lg text-center text-sm py-1 outline-none font-bold" />
              </div>
              {isHydrated ? (
                <div className="bg-blue-50 text-blue-500 text-center py-4 rounded-2xl mb-6 animate-bounce">
                  <p className="text-xs font-bold uppercase tracking-widest">✨ Goal Reached! ✨</p>
                  <p className="text-[10px] italic">Your skin is glowing already!</p>
                </div>
              ) : (
                <div className="flex flex-wrap gap-3 justify-center mb-6">
                  {[...Array(waterGoal)].map((_, i) => (
                    <div key={i} className={`w-8 h-8 rounded-full border-2 flex items-center justify-center transition-all duration-300 ${i < waterCount ? 'bg-blue-100 border-blue-200 text-blue-400 scale-110' : 'border-pink-50 text-transparent'}`}>
                      <Droplets size={14} fill={i < waterCount ? "currentColor" : "none"} />
                    </div>
                  ))}
                </div>
              )}
              <div className="flex gap-2">
                <button onClick={() => updateSettings({ waterCount: Math.min(waterCount + 1, waterGoal) })} className="flex-1 py-4 bg-gradient-to-r from-pink-300 to-pink-400 text-white rounded-2xl text-sm font-bold shadow-lg active:scale-95 transition-transform">Drink</button>
                <button onClick={() => updateSettings({ waterCount: 0 })} className="px-4 py-4 bg-gray-50 text-gray-400 rounded-2xl text-[10px] font-bold uppercase tracking-widest">Reset</button>
              </div>
            </div>

            {/* Daily Plan */}
            <div className="bg-white/90 border border-pink-100 rounded-[2rem] p-6 shadow-sm">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-medium flex items-center gap-2"><Zap size={18} className="text-yellow-400" /> Daily Plan</h2>
                <div className="text-[10px] font-bold bg-pink-100 text-pink-500 px-2 py-1 rounded-full">{glowUpCount}/{glowUpTasks.length} Done</div>
              </div>
              
              <div className="space-y-3 mb-6 bg-pink-50/30 p-3 rounded-2xl border border-pink-50">
                <div className="flex gap-2">
                    <input 
                      type="time" 
                      value={newTaskTime} 
                      onChange={(e) => setNewTaskTime(e.target.value)}
                      className="bg-white border-pink-100 border rounded-xl px-2 py-2 text-xs outline-none text-[#8e6d73] w-24"
                    />
                    <input 
                      type="text" 
                      placeholder="Add a daily goal..." 
                      value={newTaskInput} 
                      onChange={(e) => setNewTaskInput(e.target.value)}
                      className="flex-1 bg-white border-pink-100 border rounded-xl px-4 py-2 text-xs outline-none focus:ring-1 focus:ring-pink-200"
                    />
                </div>
                <button onClick={addNewGlowUpTask} className="w-full bg-pink-400 text-white py-2 rounded-xl active:scale-95 transition-transform flex items-center justify-center gap-2 text-xs font-bold">
                  <Plus size={14} /> Add to Plan
                </button>
              </div>

              <div className="space-y-2 max-h-[400px] overflow-y-auto pr-1">
                {glowUpTasks.map(task => (
                  <div key={task.id} className={`flex items-center gap-3 p-3 rounded-2xl border transition-all ${task.completed ? 'bg-pink-50/50 border-pink-100' : 'bg-white border-pink-50'}`}>
                    <div onClick={() => toggleGlowUp(task.id)} className={`w-5 h-5 rounded-lg border-2 flex items-center justify-center cursor-pointer transition-colors ${task.completed ? 'bg-pink-400 border-pink-400' : 'border-pink-100'}`}>
                      {task.completed && <CheckCircle2 size={12} className="text-white" />}
                    </div>
                    <div className="flex-1 flex flex-col" onClick={() => toggleGlowUp(task.id)}>
                        <span className={`text-xs font-medium cursor-pointer ${task.completed ? 'line-through opacity-40' : ''}`}>{task.text}</span>
                        {task.time && <span className="text-[9px] font-bold opacity-30 flex items-center gap-1 uppercase"><Clock size={8}/> {task.time}</span>}
                    </div>
                    <button onClick={() => removeGlowUpTask(task.id)} className="text-pink-100 hover:text-red-300 transition-colors">
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'study' && (
          <div className="space-y-6 animate-in slide-in-from-right-4 duration-500">
            <div className="bg-white/90 border border-pink-100 rounded-[2.5rem] p-8 text-center shadow-sm relative overflow-hidden">
              <button 
                onClick={() => setShowTimerSettings(!showTimerSettings)}
                className="absolute top-6 right-6 p-2 text-pink-200 hover:text-pink-400 transition-colors z-10"
              >
                <Settings2 size={20} />
              </button>

              {activeWorkout && (
                <div className="absolute top-0 left-0 w-full bg-pink-100 py-2 text-[10px] font-bold uppercase tracking-widest text-pink-500">
                  Exercising: {activeWorkout.name}
                </div>
              )}

              <span className={`text-[10px] font-bold uppercase tracking-[0.2em] px-4 py-1.5 rounded-full mb-6 inline-block mt-4 ${isBreak ? 'bg-green-50 text-green-500' : 'bg-pink-50 text-pink-400'}`}>
                {activeWorkout ? 'Training Session' : isBreak ? 'Tea Break' : 'Focus Session'}
              </span>
              
              <div className="text-7xl font-light text-pink-400 mb-8 tabular-nums tracking-tighter drop-shadow-sm">
                {String(timerMinutes).padStart(2, '0')}:{String(timerSeconds).padStart(2, '0')}
              </div>

              {showTimerSettings ? (
                <div className="mb-8 p-6 bg-pink-50/50 rounded-3xl border border-pink-100 space-y-4">
                  <div className="flex justify-between items-center">
                    <label className="text-[10px] font-bold uppercase opacity-50">Focus (min)</label>
                    <input type="number" value={focusTime} onChange={(e) => setFocusTime(parseInt(e.target.value) || 1)} className="w-16 bg-white border border-pink-100 rounded-lg text-center py-1 text-sm outline-none" />
                  </div>
                  <div className="flex justify-between items-center">
                    <label className="text-[10px] font-bold uppercase opacity-50">Break (min)</label>
                    <input type="number" value={breakTime} onChange={(e) => setBreakTime(parseInt(e.target.value) || 1)} className="w-16 bg-white border border-pink-100 rounded-lg text-center py-1 text-sm outline-none" />
                  </div>
                  <button onClick={() => applyTimerSettings(focusTime, breakTime)} className="w-full py-2 bg-pink-400 text-white rounded-xl text-xs font-bold shadow-md">Apply New Times</button>
                </div>
              ) : activeWorkout ? (
                <div className="mb-8 p-4 bg-pink-50/50 rounded-2xl text-xs leading-relaxed italic border border-pink-100 animate-in fade-in duration-700">
                  <div className="flex items-center gap-1 mb-2 font-bold text-pink-400"><Info size={12}/> Guide</div>
                  "{activeWorkout.instructions}"
                </div>
              ) : (
                <div className="mb-8 h-[72px] flex items-center justify-center italic opacity-30 text-xs text-center px-4">"The only way to achieve the impossible is to believe it is possible."</div>
              )}

              <div className="flex justify-center gap-6 mb-8">
                <button onClick={() => setIsActive(!isActive)} className="w-16 h-16 bg-gradient-to-br from-pink-300 to-pink-400 text-white rounded-full flex items-center justify-center shadow-xl active:scale-90 transition-all">{isActive ? <Pause size={28} /> : <Play size={28} className="ml-1" />}</button>
                <button onClick={resetTimer} className="w-16 h-16 bg-pink-50 text-pink-300 rounded-full flex items-center justify-center active:scale-90"><RotateCcw size={28} /></button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'notes' && (
          <div className="space-y-4 animate-in zoom-in-95 duration-500">
            <h2 className="text-xl font-serif px-2">Dear Diary</h2>
            <DiarySection onAddNote={handleAddNote} />
            <div className="space-y-4">
              {notes.map((note) => (
                <div key={note.id} className="bg-white/90 border border-pink-100 rounded-3xl p-6 shadow-sm relative group">
                  <div className="flex justify-between items-center mb-4">
                    <span className="text-[10px] font-bold text-pink-300 uppercase tracking-widest">{note.date}</span>
                    <button onClick={() => handleDeleteNote(note.id)} className="text-pink-100 group-hover:text-pink-400 transition-colors"><Trash2 size={16} /></button>
                  </div>
                  <p className="text-sm italic text-[#8e6d73]/80 leading-relaxed font-serif whitespace-pre-wrap">"{note.text}"</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'pilates' && (
          <div className="space-y-6 animate-in fade-in duration-500">
            <div className="text-center py-4">
              <div className="w-16 h-16 bg-pink-100 rounded-full flex items-center justify-center mx-auto text-pink-400 mb-4 shadow-inner"><Flower2 size={32} /></div>
              <h3 className="font-serif italic text-xl">Pilates Studio</h3>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-40 mt-1">Tap an exercise to begin</p>
            </div>
            
            <div className="grid grid-cols-1 gap-4">
              {pilatesExercises.map((ex, idx) => (
                <div key={idx} onClick={() => startPilates(ex)} className="bg-white/80 border border-pink-50 p-5 rounded-[2rem] flex justify-between items-center group hover:border-pink-400 hover:bg-pink-50/30 transition-all cursor-pointer">
                  <div>
                    <h4 className="font-medium text-sm mb-1">{ex.name}</h4>
                    <div className="flex gap-2">
                      <span className="text-[8px] bg-pink-50 text-pink-400 px-2 py-0.5 rounded-full font-bold uppercase">{ex.focus}</span>
                      <span className="text-[8px] bg-gray-50 text-gray-400 px-2 py-0.5 rounded-full font-bold uppercase">{ex.duration} mins</span>
                    </div>
                  </div>
                  <div className="w-10 h-10 rounded-full bg-pink-50 text-pink-300 flex items-center justify-center group-hover:bg-pink-400 group-hover:text-white transition-all shadow-sm">
                    <Play size={16} className="ml-0.5" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Navigation */}
      <nav className="fixed bottom-8 left-1/2 -translate-x-1/2 w-[92%] max-w-md bg-white/95 backdrop-blur-md border border-pink-100 shadow-[0_20px_50px_rgba(255,182,193,0.3)] rounded-[2.5rem] px-4 py-3 flex justify-around items-center z-50">
        <button onClick={() => setActiveTab('home')} className={`p-3 rounded-2xl transition-all duration-300 ${activeTab === 'home' ? 'bg-pink-400 text-white shadow-lg scale-110' : 'text-pink-200 hover:text-pink-300'}`}><Flower2 size={22} /></button>
        <button onClick={() => setActiveTab('study')} className={`p-3 rounded-2xl transition-all duration-300 ${activeTab === 'study' ? 'bg-pink-400 text-white shadow-lg scale-110' : 'text-pink-200 hover:text-pink-300'}`}><Brain size={22} /></button>
        <button onClick={() => setActiveTab('notes')} className={`p-3 rounded-2xl transition-all duration-300 ${activeTab === 'notes' ? 'bg-pink-400 text-white shadow-lg scale-110' : 'text-pink-200 hover:text-pink-300'}`}><Edit3 size={22} /></button>
        <button onClick={() => setActiveTab('pilates')} className={`p-3 rounded-2xl transition-all duration-300 ${activeTab === 'pilates' ? 'bg-pink-400 text-white shadow-lg scale-110' : 'text-pink-200 hover:text-pink-300'}`}><Heart size={22} /></button>
      </nav>
    </div>
  );
};

export default App;