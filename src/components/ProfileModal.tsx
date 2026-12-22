import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { TravellerProfile } from '../types/travel';

interface ProfileModalProps {
  open: boolean;
  profile: TravellerProfile;
  onClose: () => void;
  onSave: (next: TravellerProfile) => void;
  onSignOut: () => void;
}

export function ProfileModal({
  open,
  profile,
  onClose,
  onSave,
  onSignOut,
}: ProfileModalProps) {
  const [name, setName] = useState(profile.name);
  const [email, setEmail] = useState(profile.email);
  const [homeCity, setHomeCity] = useState(profile.homeCity);
  const [preferredStyle, setPreferredStyle] = useState(
    profile.preferredStyle || 'Balanced Luxury'
  );

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSave({
      name: name.trim(),
      email: email.trim(),
      homeCity: homeCity.trim(),
      preferredStyle,
      signedIn: true,
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#161512]/60 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-md bg-[#FCFAF7] border border-[#DED8CC] p-6 md:p-8 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-[#EFECE5] pb-4 mb-5">
          <div>
            <p className="text-[11px] font-medium tracking-[0.08em] text-[#8A6D3B] mb-1">
              Traveller Profile
            </p>
            <h2
              id="profile-modal-title"
              className="font-editorial text-3xl text-[#1E1D1B]"
            >
              {profile.signedIn ? 'Manage Your Profile' : 'Personalize Your Journeys'}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close profile dialog"
            onClick={onClose}
            className="h-9 w-9 inline-flex items-center justify-center text-[#69645B] hover:text-[#1E1D1B]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="text-[12px] leading-relaxed text-[#69645B] mb-5">
          Save your home departure city and travel style locally in this browser to prefill route
          searches and AI itineraries.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-[11px] font-medium tracking-[0.06em] text-[#69645B]">
              Full Name
            </span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              placeholder="Your name"
              className="h-11 border border-[#DED8CC] bg-[#F7F5F0] px-3.5 text-[14px] text-[#1E1D1B] focus:border-[#2C332B] focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-[11px] font-medium tracking-[0.06em] text-[#69645B]">
              Email (Optional)
            </span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="traveller@example.com"
              className="h-11 border border-[#DED8CC] bg-[#F7F5F0] px-3.5 text-[14px] text-[#1E1D1B] focus:border-[#2C332B] focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-[11px] font-medium tracking-[0.06em] text-[#69645B]">
              Home Departure City
            </span>
            <input
              type="text"
              value={homeCity}
              onChange={(e) => setHomeCity(e.target.value)}
              placeholder="e.g. Bengaluru, London, San Francisco"
              className="h-11 border border-[#DED8CC] bg-[#F7F5F0] px-3.5 text-[14px] text-[#1E1D1B] focus:border-[#2C332B] focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-[11px] font-medium tracking-[0.06em] text-[#69645B]">
              Preferred Travel Style
            </span>
            <select
              value={preferredStyle}
              onChange={(e) => setPreferredStyle(e.target.value)}
              className="h-11 border border-[#DED8CC] bg-[#F7F5F0] px-3.5 text-[14px] text-[#1E1D1B] focus:border-[#2C332B] focus:outline-none"
            >
              <option>Essential / Value</option>
              <option>Comfort Mid-Range</option>
              <option>Balanced Luxury</option>
              <option>Ultra-Luxury Estate</option>
            </select>
          </label>

          <div className="pt-3 flex items-center justify-between gap-3">
            {profile.signedIn ? (
              <button
                type="button"
                onClick={() => {
                  onSignOut();
                  onClose();
                }}
                className="text-[12px] text-[#69645B] hover:text-[#A6513B]"
              >
                Sign Out
              </button>
            ) : (
              <span />
            )}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 text-[12px] font-medium text-[#69645B] hover:text-[#1E1D1B]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="bg-[#2C332B] px-5 py-2.5 text-[12px] font-medium tracking-[0.04em] text-[#FCFAF7] hover:bg-[#212720]"
              >
                Save Profile
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
