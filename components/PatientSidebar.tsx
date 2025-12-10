import React from 'react';
import { User, AlertCircle, CheckCircle, Activity } from 'lucide-react';
import { Patient, RiskLevel } from '../types';

interface PatientStateSummary {
  patient: Patient;
  riskLevel: RiskLevel;
  heartRate: number;
  simulationMode: 'stable' | 'sepsis_onset';
}

interface PatientSidebarProps {
  patients: PatientStateSummary[];
  selectedPatientId: string;
  onSelectPatient: (id: string) => void;
  isOpen: boolean;
  onToggle: () => void;
}

const PatientSidebar: React.FC<PatientSidebarProps> = ({ 
  patients, 
  selectedPatientId, 
  onSelectPatient,
  isOpen,
  onToggle
}) => {

  const getRiskColor = (level: RiskLevel) => {
    switch (level) {
      case RiskLevel.CRITICAL: return 'text-alert-critical';
      case RiskLevel.HIGH: return 'text-alert-high';
      case RiskLevel.ELEVATED: return 'text-alert-medium';
      default: return 'text-alert-low';
    }
  };

  const getRiskBg = (level: RiskLevel) => {
     switch (level) {
      case RiskLevel.CRITICAL: return 'bg-alert-critical/20 border-alert-critical';
      case RiskLevel.HIGH: return 'bg-alert-high/20 border-alert-high';
      case RiskLevel.ELEVATED: return 'bg-alert-medium/20 border-alert-medium';
      default: return 'bg-transparent border-transparent';
    }
  };

  return (
    <>
      {/* Mobile Overlay */}
      <div 
        className={`fixed inset-0 bg-black/80 z-20 lg:hidden transition-opacity ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        onClick={onToggle}
      />

      {/* Sidebar Panel */}
      <div className={`fixed lg:static top-0 left-0 h-full w-72 bg-medical-panel border-r border-gray-800 z-30 transition-transform duration-300 transform ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'} flex flex-col`}>
        
        <div className="p-4 border-b border-gray-800 flex items-center gap-3 bg-gray-900/50">
           <div className="bg-blue-600/20 p-2 rounded-lg text-blue-400">
             <Activity size={20} />
           </div>
           <div>
             <h2 className="text-white font-bold text-sm">ICU Ward A</h2>
             <p className="text-xs text-gray-500">10 Active Patients</p>
           </div>
        </div>

        <div className="flex-grow overflow-y-auto p-2 space-y-1 custom-scrollbar">
          {patients.map((p) => (
            <button
              key={p.patient.id}
              onClick={() => {
                onSelectPatient(p.patient.id);
                if (window.innerWidth < 1024) onToggle();
              }}
              className={`w-full text-left p-3 rounded-xl border transition-all duration-200 group relative overflow-hidden ${
                selectedPatientId === p.patient.id 
                  ? 'bg-blue-900/30 border-blue-500/50 shadow-lg shadow-blue-900/20' 
                  : 'bg-transparent border-transparent hover:bg-gray-800/50 hover:border-gray-700'
              }`}
            >
              <div className="flex justify-between items-start mb-1">
                <span className={`text-sm font-bold ${selectedPatientId === p.patient.id ? 'text-white' : 'text-gray-300 group-hover:text-white'}`}>
                  {p.patient.name}
                </span>
                {p.simulationMode === 'sepsis_onset' && (
                  <span className="flex h-2 w-2 relative">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
                  </span>
                )}
              </div>
              
              <div className="flex justify-between items-center">
                 <span className="text-xs text-gray-500 font-mono">{p.patient.id}</span>
                 <div className="flex items-center gap-2">
                    <span className={`text-xs font-mono ${p.heartRate > 100 ? 'text-red-400' : 'text-gray-400'}`}>
                      {p.heartRate.toFixed(0)} <span className="text-[10px]">BPM</span>
                    </span>
                 </div>
              </div>

              {/* Status Indicator Bar */}
              {p.riskLevel !== RiskLevel.NORMAL && (
                 <div className={`mt-2 text-[10px] px-2 py-0.5 rounded border flex items-center justify-between ${getRiskBg(p.riskLevel)} ${getRiskColor(p.riskLevel)}`}>
                    <span className="font-bold uppercase">{p.riskLevel} RISK</span>
                    <AlertCircle size={10} />
                 </div>
              )}
            </button>
          ))}
        </div>

        <div className="p-4 border-t border-gray-800 text-xs text-center text-gray-600 bg-gray-900/30">
          Ward Monitor System v2.0
        </div>
      </div>
    </>
  );
};

export default PatientSidebar;