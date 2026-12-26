'use client';

import { useState } from 'react';
import { X, Plus, Minus } from 'lucide-react';
import { MenuItem, OrderItem } from '@/lib/types';
import {
  NOODLE_TYPES,
  NOODLE_SIZES,
  NOODLE_TOPPINGS,
  SPECIAL_REQUESTS,
} from '@/lib/noodle-options';
import { StaffLang, UI_TEXT, getItemName } from '@/lib/i18n';

export default function NoodleCustomizeModal({
  item,
  lang = 'th',
  onClose,
  onConfirm,
}: {
  item: MenuItem;
  lang?: StaffLang;
  onClose: () => void;
  onConfirm: (orderItem: OrderItem) => void;
}) {
  const t = UI_TEXT[lang];
  const getOptLabel = (opt: { label_th: string; label_en: string; label_my: string }) =>
    lang === 'en' ? opt.label_en : lang === 'my' ? opt.label_my : opt.label_th;
  const isNoodle = item.isNoodle !== false && item.category_id === 'c1';
  const [dining, setDining] = useState<'ทานที่ร้าน' | 'กลับบ้าน'>('ทานที่ร้าน');
  const [noodleType, setNoodleType] = useState(NOODLE_TYPES[0].label_th);
  const [sizeId, setSizeId] = useState('regular');
  const [toppings, setToppings] = useState<string[]>([]);
  const [requests, setRequests] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const [qty, setQty] = useState(1);

  const selectedSize = NOODLE_SIZES.find((s) => s.id === sizeId) || NOODLE_SIZES[0];
  const hasStewedBeef = toppings.includes('เนื้อเปื่อย');
  const unitPrice =
    item.price +
    (isNoodle ? selectedSize.extraPrice : 0) +
    (isNoodle && hasStewedBeef ? 5 : 0);

  const toggleItem = (list: string[], setList: (v: string[]) => void, val: string) => {
    setList(list.includes(val) ? list.filter((x) => x !== val) : [...list, val]);
  };

  const handleConfirm = () => {
    const options: string[] = [dining];
    if (isNoodle) {
      if (item.id !== 'i4') {
        options.push(noodleType);
      }
      options.push(selectedSize.label_th);
      options.push(...toppings);
      options.push(...requests);
    }
    if (note.trim()) {
      options.push(`หมายเหตุ: ${note.trim()}`);
    }

    onConfirm({
      itemId: item.id,
      name_th: item.name_th,
      name_en: item.name_en,
      unitPrice,
      qty,
      options,
      note: note.trim() || undefined,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl animate-fade-in">
        {/* Header */}
        <div className="flex items-center gap-3 p-4 border-b border-stone-100">
          <img
            src={item.image_url}
            alt={item.name_th}
            className="w-14 h-14 rounded-2xl object-cover bg-stone-100 shrink-0"
          />
          <div className="flex-1 min-w-0">
            <h3 className="font-bold text-base text-stone-900 truncate">{getItemName(item, lang)}</h3>
            <p className="text-xs text-stone-500 truncate">{item.name_en}</p>
            <p className="text-sm font-bold text-[#EA580C] mt-0.5">฿{unitPrice}</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-600 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 overflow-y-auto space-y-5 flex-1">
          {/* Dining Option */}
          <div>
            <p className="text-xs font-bold text-stone-500 uppercase tracking-wider mb-2">
              {t.diningOption}
            </p>
            <div className="grid grid-cols-2 gap-2">
              {(['ทานที่ร้าน', 'กลับบ้าน'] as const).map((opt) => (
                <button
                  key={opt}
                  onClick={() => setDining(opt)}
                  className={`py-2.5 px-3 rounded-xl text-sm font-semibold border transition cursor-pointer ${
                    dining === opt
                      ? 'bg-[#7C2D12] text-white border-[#7C2D12]'
                      : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
                  }`}
                >
                  {opt === 'ทานที่ร้าน' ? `🍽️ ${t.dineIn}` : `🛍️ ${t.takeaway}`}
                </button>
              ))}
            </div>
          </div>

          {isNoodle && (
            <>
              {/* Noodle Type (skip for Kao Lao i4) */}
              {item.id !== 'i4' && (
                <div>
                  <p className="text-xs font-bold text-stone-500 uppercase tracking-wider mb-2">
                    {t.chooseNoodle}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {NOODLE_TYPES.map((n) => (
                      <button
                        key={n.id}
                        onClick={() => setNoodleType(n.label_th)}
                        className={`px-3.5 py-2 rounded-xl text-sm font-medium border transition cursor-pointer ${
                          noodleType === n.label_th
                            ? 'bg-[#EA580C] text-white border-[#EA580C]'
                            : 'bg-white text-stone-700 border-stone-200 hover:bg-orange-50'
                        }`}
                      >
                        {getOptLabel(n)}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Size */}
              <div>
                <p className="text-xs font-bold text-stone-500 uppercase tracking-wider mb-2">
                  {t.bowlSize}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {NOODLE_SIZES.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => setSizeId(s.id)}
                      className={`py-2.5 px-3 rounded-xl text-sm font-medium border transition text-left flex items-center justify-between cursor-pointer ${
                        sizeId === s.id
                          ? 'bg-[#EA580C] text-white border-[#EA580C]'
                          : 'bg-white text-stone-700 border-stone-200 hover:bg-orange-50'
                      }`}
                    >
                      <span>{getOptLabel(s)}</span>
                      {s.extraPrice > 0 && (
                        <span className="text-xs opacity-90">+฿{s.extraPrice}</span>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {/* Toppings */}
              <div>
                <p className="text-xs font-bold text-stone-500 uppercase tracking-wider mb-2">
                  {t.chooseToppings} <span className="text-[#EA580C] font-normal">{t.stewedBeefNote}</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {NOODLE_TOPPINGS.map((tOpt) => {
                    const active = toppings.includes(tOpt.label_th);
                    return (
                      <button
                        key={tOpt.id}
                        onClick={() => toggleItem(toppings, setToppings, tOpt.label_th)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition cursor-pointer ${
                          active
                            ? 'bg-amber-600 text-white border-amber-600'
                            : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-amber-50'
                        }`}
                      >
                        {getOptLabel(tOpt)}
                        {tOpt.extraPrice > 0 ? ` (+${tOpt.extraPrice})` : ''}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Special requests */}
              <div>
                <p className="text-xs font-bold text-stone-500 uppercase tracking-wider mb-2">
                  {t.specialRequests}
                </p>
                <div className="flex flex-wrap gap-2">
                  {SPECIAL_REQUESTS.map((r) => {
                    const active = requests.includes(r.label_th);
                    return (
                      <button
                        key={r.id}
                        onClick={() => toggleItem(requests, setRequests, r.label_th)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition cursor-pointer ${
                          active
                            ? 'bg-stone-800 text-white border-stone-800'
                            : 'bg-stone-50 text-stone-700 border-stone-200'
                        }`}
                      >
                        {getOptLabel(r)}
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {/* Note */}
          <div>
            <p className="text-xs font-bold text-stone-500 uppercase tracking-wider mb-1.5">
              {t.noteToKitchen}
            </p>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t.notePlaceholder}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-[#EA580C]"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-stone-100 bg-stone-50 flex items-center gap-3">
          <div className="flex items-center gap-2 bg-white border border-stone-200 rounded-xl px-2 py-1">
            <button
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              className="p-1.5 text-stone-600 hover:text-stone-900 cursor-pointer"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="w-6 text-center font-bold text-sm">{qty}</span>
            <button
              onClick={() => setQty((q) => q + 1)}
              className="p-1.5 text-stone-600 hover:text-stone-900 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <button
            onClick={handleConfirm}
            className="flex-1 bg-[#EA580C] hover:bg-[#C2410C] text-white font-bold py-3 px-4 rounded-xl shadow-md transition flex items-center justify-between cursor-pointer"
          >
            <span>{t.addToCart}</span>
            <span>฿{unitPrice * qty}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
