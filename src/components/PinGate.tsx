'use client';

import { useState, useEffect, ReactNode } from 'react';
import { Lock, Delete, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { StaffMember } from '@/lib/types';

export default function PinGate({
  children,
}: {
  children: (staff: StaffMember, logout: () => void) => ReactNode;
}) {
  const [staff, setStaff] = useState<StaffMember | null>(null);
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      try {
        const saved = sessionStorage.getItem('noodle_pos_staff');
        if (saved) {
          setStaff(JSON.parse(saved));
        }
      } catch {
        // ignore
      }
      setChecked(true);
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const submitPin = async (code: string) => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/staff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'verify_pin', pin: code }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setStaff(data.staff);
        sessionStorage.setItem('noodle_pos_staff', JSON.stringify(data.staff));
      } else {
        setError(data.message || 'รหัส PIN ไม่ถูกต้อง');
        setPin('');
      }
    } catch {
      setError('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้');
      setPin('');
    } finally {
      setLoading(false);
    }
  };

  const handleDigit = (digit: string) => {
    if (loading || pin.length >= 4) return;
    const next = pin + digit;
    setPin(next);
    setError('');
    if (next.length === 4) {
      submitPin(next);
    }
  };

  const handleBackspace = () => {
    if (loading) return;
    setPin((prev) => prev.slice(0, -1));
  };

  const handleLogout = () => {
    sessionStorage.removeItem('noodle_pos_staff');
    setStaff(null);
    setPin('');
  };

  if (!checked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF8F5]">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#7C2D12]" />
      </div>
    );
  }

  if (staff) {
    return <>{children(staff, handleLogout)}</>;
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#7C2D12] to-[#431407] flex flex-col items-center justify-center p-4 text-white">
      <div className="w-full max-w-xs bg-white text-stone-800 rounded-3xl p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <Link href="/" className="text-xs text-stone-500 hover:text-stone-800 flex items-center gap-1">
            <ArrowLeft className="w-3.5 h-3.5" /> หน้าสั่งอาหาร
          </Link>
          <span className="text-xs text-stone-400">PIN: 1111 / 9999</span>
        </div>

        <div className="text-center mb-6">
          <div className="w-14 h-14 bg-orange-100 text-[#7C2D12] rounded-2xl flex items-center justify-center mx-auto mb-3">
            <Lock className="w-7 h-7" />
          </div>
          <h2 className="text-lg font-bold">เข้าสู่ระบบพนักงาน</h2>
          <p className="text-xs text-stone-500 mt-0.5">กรอกรหัส PIN 4 หลัก</p>
        </div>

        {/* PIN Dots */}
        <div className="flex justify-center gap-4 mb-4">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className={`w-4 h-4 rounded-full border-2 transition-all ${
                idx < pin.length
                  ? 'bg-[#EA580C] border-[#EA580C] scale-110'
                  : 'border-stone-300 bg-stone-100'
              }`}
            />
          ))}
        </div>

        {error && (
          <p className="text-center text-xs text-red-600 font-medium mb-3">{error}</p>
        )}

        {/* Numpad */}
        <div className="grid grid-cols-3 gap-2.5 mt-4">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
            <button
              key={d}
              onClick={() => handleDigit(d)}
              disabled={loading}
              className="h-14 rounded-2xl bg-stone-100 hover:bg-orange-50 active:bg-orange-100 text-xl font-bold text-stone-800 transition cursor-pointer"
            >
              {d}
            </button>
          ))}
          <button
            onClick={() => setPin('')}
            disabled={loading}
            className="h-14 rounded-2xl bg-stone-50 hover:bg-stone-100 text-xs font-medium text-stone-500 transition cursor-pointer"
          >
            ล้าง
          </button>
          <button
            onClick={() => handleDigit('0')}
            disabled={loading}
            className="h-14 rounded-2xl bg-stone-100 hover:bg-orange-50 active:bg-orange-100 text-xl font-bold text-stone-800 transition cursor-pointer"
          >
            0
          </button>
          <button
            onClick={handleBackspace}
            disabled={loading}
            className="h-14 rounded-2xl bg-stone-50 hover:bg-stone-100 flex items-center justify-center text-stone-600 transition cursor-pointer"
          >
            <Delete className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
