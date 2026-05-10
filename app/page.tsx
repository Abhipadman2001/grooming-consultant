import LiveMirror from '../components/LiveMirror';

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-950 p-4">
      {/* Title Section */}
      <div className="text-center mb-8">
        <h1 className="text-4xl font-extrabold text-white tracking-tight">
          Virtual <span className="text-blue-500">Grooming</span> Consultant
        </h1>
        <p className="text-slate-500 mt-2">MCA S4 Project - LMCST</p>
      </div>

      {/* The AI Mirror Component */}
      <LiveMirror />

      {/* Status Bar */}
      <div className="mt-8 p-4 bg-slate-900 rounded-xl border border-slate-800 text-slate-400">
        <p className="flex items-center gap-2">
          <span className="h-2 w-2 bg-green-500 rounded-full animate-ping"></span>
          Active Style: <span className="text-green-400 font-bold ml-1">Short Box Beard</span>
        </p>
      </div>
    </main>
  );
}