import { useState, useEffect, useRef, useId, createContext, useContext, type CSSProperties, type FormEvent, type ChangeEvent } from "react";
import headerColors from "../header-colors.json";
import { loadPlots, storePlots, type Plot } from "../plot-storage";
import { DeviceProvider, useDevice } from "../device";
import { FieldStatusProvider, useFieldStatus } from "../field-status-provider";
import { levelLabels, levelMessages, supportedCrops, type Level, type Variable } from "../field-status";
import { useVoiceReport } from "../voice-report";
import { loadSettings, storeSettings, type Settings as AppSettings } from "../settings-storage";
import voiceLanguages from "../config/voice-languages.json";
import { hasHost, nativeBridge, requestHost, type PhotoSource, type PlantRequest, type PlantReport } from "../host-bridge";
import { photoJpeg } from "../web-photo";
import {
  Leaf,
  Bluetooth,
  BluetoothConnected,
  Bell,
  ChevronDown,
  Droplets,
  Thermometer,
  Zap,
  FlaskConical,
  Cloud,
  CloudUpload,
  Play,
  Pause,
  Square,
  RefreshCw,
  Home,
  Lightbulb,
  User,
  Eye,
  EyeOff,
  ArrowLeft,
  CheckCircle2,
  Battery,
  Wifi,
  Settings,
  LogOut,
  ChevronRight,
  Sprout,
  BookOpen,
  Globe,
  Shield,
  Camera,
  Edit3,
  AlertTriangle,
  TrendingUp,
  X,
  Volume2,
  Calendar,
  ShoppingBag,
  Beaker,
  TreePine,
  Award,
  DollarSign,
  Clock,
  ChevronUp,
  Info,
  BarChart2,
  Star,
  Package,
  MapPin,
  Recycle,
  Bug,
  Scissors,
  Droplet,
  Wheat,
  Plus,
  Image as ImageIcon,
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────

type Screen =
  | "login"
  | "signup-phone"
  | "signup-otp"
  | "signup-form"
  | "home"
  | "advice"
  | "plant-analysis"
  | "fertilizer-rec"
  | "crop-rec"
  | "crop-details"
  | "soil-health"
  | "planner"
  | "value-addition"
  | "profile"
  | "add-field";

type NavTab = "home" | "recommendations" | "planner" | "profile";
const sampleFieldNames = ["Parcelle Nord", "Parcelle Sud", "Parcelle Est"];
// Demo fields need a crop too, so their badges, alert and voice report work.
const sampleFieldCrops: Record<string, string> = { "Parcelle Nord": "Maïs", "Parcelle Sud": "Sorgho", "Parcelle Est": "Tomate" };
const FieldContext = createContext<{
  plots: Plot[];
  fieldNames: string[];
  field: string;
  setField: (name: string) => void;
}>({ plots: [], fieldNames: sampleFieldNames, field: sampleFieldNames[0], setField: () => {} });

// ─── Reusable Components ──────────────────────────────────────────────────────

function AppLogo({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const s = { sm: "w-10 h-10", md: "w-16 h-16", lg: "w-20 h-20" };
  const i = { sm: 20, md: 30, lg: 38 };
  return (
    <div className={`${s[size]} rounded-2xl agrismart-logo flex flex-col items-center justify-center shadow-lg`}>
      <Leaf size={i[size]} className="text-white" strokeWidth={2} />
    </div>
  );
}

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`bg-white rounded-2xl shadow-sm border border-border ${className}`}>{children}</div>;
}

function PrimaryButton({ children, onClick, disabled, type = "button", variant = "primary", className = "" }: {
  children: React.ReactNode; onClick?: () => void; disabled?: boolean; type?: "button" | "submit";
  variant?: "primary" | "outline" | "danger"; className?: string;
}) {
  const base = "w-full py-4 rounded-xl font-bold text-sm tracking-wide transition-all active:scale-95 flex items-center justify-center gap-2 disabled:opacity-50";
  const v = {
    primary: "bg-primary text-white shadow-md hover:bg-green-700",
    outline: "border-2 border-primary text-primary hover:bg-secondary",
    danger: "border-2 border-red-200 bg-red-50 text-red-600 hover:bg-red-100",
  };
  return <button type={type} onClick={onClick} disabled={disabled} className={`${base} ${v[variant]} ${className}`}>{children}</button>;
}

function InputField({ label, type = "text", value, onChange, placeholder, readOnly, rightEl, inputMode, required, error }: {
  label: string; type?: string; value: string; onChange?: (v: string) => void;
  placeholder?: string; readOnly?: boolean; rightEl?: React.ReactNode;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"]; required?: boolean; error?: string;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-xs font-bold text-foreground">{label}</label>
      <div className="relative flex items-center">
        <input
          id={id} type={type} value={value} readOnly={readOnly} inputMode={inputMode} required={required}
          onChange={(e) => onChange?.(e.target.value)} placeholder={placeholder}
          aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined}
          className={`w-full pl-4 ${rightEl ? "pr-12" : "pr-4"} py-3.5 rounded-xl border border-border focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary text-base transition-all ${readOnly ? "bg-muted text-muted-foreground" : "bg-white"}`}
        />
        {rightEl && <span className="absolute right-3">{rightEl}</span>}
      </div>
      {error && <p id={`${id}-error`} role="alert" className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

function SelectField({ label, value, onChange, options, placeholder, required, error }: {
  label: string; value: string; onChange: (v: string) => void; options: string[];
  placeholder?: string; required?: boolean; error?: string;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-xs font-bold text-foreground">{label}</label>
      <div className="relative">
        <select id={id} value={value} required={required} onChange={(e) => onChange(e.target.value)}
          aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined}
          className="w-full pl-4 pr-10 py-3.5 rounded-xl border border-border bg-white focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary text-base appearance-none transition-all">
          {placeholder && <option value="" disabled={required}>{placeholder}</option>}
          {options.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
        <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
      </div>
      {error && <p id={`${id}-error`} role="alert" className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

const levelBadgeStyles: Record<Level, string> = {
  low: "bg-amber-100 text-amber-700",
  good: "bg-emerald-100 text-emerald-700",
  high: "bg-red-100 text-red-700",
};

function SensorCard({ label, value, unit, icon, level, color, bg }: {
  label: string; value: number; unit: string; icon: React.ReactNode;
  level: Level | null; color: string; bg: string;
}) {
  return (
    <Card className={`p-3 ${level === "good" ? "border-emerald-100" : level === "high" ? "border-red-100" : level === "low" ? "border-amber-100" : ""}`}>
      <div className="flex items-center justify-between mb-2">
        <div className={`w-8 h-8 rounded-lg ${bg} flex items-center justify-center ${color}`}>{icon}</div>
        {level && (
          <span className={`text-[14px] font-bold px-1.5 py-0.5 rounded-full ${levelBadgeStyles[level]}`}>
            {levelLabels[level]}
          </span>
        )}
      </div>
      <div className="flex items-baseline gap-1">
        <span className="text-2xl font-extrabold text-foreground">{value.toLocaleString("fr-FR")}</span>
        <span className="text-xs text-muted-foreground">{unit}</span>
      </div>
      <p className="text-[14px] text-muted-foreground font-semibold mt-0.5">{label}</p>
    </Card>
  );
}

// Speaker button: reads the field report aloud. Tap while playing stops it;
// tap again starts the report from the beginning.
function VoiceFAB() {
  const { playing, toggle } = useVoiceReport();
  const [notice, setNotice] = useState<string | null>(null);
  const active = playing;

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 3500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  return (
    <>
    {notice && (
      <p role="status" className="fixed bottom-36 right-4 left-4 z-40 rounded-xl bg-foreground/90 text-white text-xs font-semibold px-3 py-2 text-center shadow-lg">{notice}</p>
    )}
    <button
      onClick={() => { const problem = toggle(); if (problem) setNotice(problem); }}
      aria-label="Assistant vocal"
      aria-pressed={active}
      className={`fixed bottom-20 right-4 z-40 w-14 h-14 rounded-full shadow-xl flex items-center justify-center transition-all active:scale-90 ${
        active ? "bg-green-700 scale-110" : "bg-primary"
      }`}
    >
      <Volume2 size={22} className="text-white" />
      {active && <span className="absolute inset-0 rounded-full bg-primary/40 animate-ping" />}
    </button>
    </>
  );
}

function BottomNav({ active, onNav }: { active: NavTab; onNav: (s: Screen) => void }) {
  const tabs: ({ id: NavTab; screen: Screen; label: string; icon: React.ReactNode } | null)[] = [
    { id: "home", screen: "home", label: "Accueil", icon: <Home size={22} /> },
    { id: "recommendations", screen: "advice", label: "Conseils", icon: <Lightbulb size={22} /> },
    null,
    { id: "planner", screen: "planner", label: "Planning", icon: <Calendar size={22} /> },
    { id: "profile", screen: "profile", label: "Profil", icon: <User size={22} /> },
  ];
  return (
    <nav aria-label="Navigation principale" className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full sm:max-w-sm bg-white border-t border-border shadow-xl z-50">
      <div className="grid grid-cols-5">
        {tabs.map((tab) => {
          if (!tab) {
            return (
              <button key="add-field" type="button" aria-label="Ajouter une parcelle" onClick={() => onNav("add-field")}
                className="relative flex flex-col items-center justify-end min-h-17 pb-2 text-primary">
                <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 w-14 h-14 rounded-full border-4 border-background bg-primary text-white shadow-md flex items-center justify-center">
                  <Plus size={26} strokeWidth={2.4} aria-hidden="true" />
                </span>
                <span className="font-bold text-[14px]">Ajouter</span>
              </button>
            );
          }
          const isActive = active === tab.id;
          return (
            <button key={tab.id} type="button" aria-current={isActive ? "page" : undefined} onClick={() => onNav(tab.screen)}
              className={`min-h-17 py-2 flex flex-col items-center justify-center gap-0.5 transition-colors ${isActive ? "text-primary" : "text-muted-foreground"}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${isActive ? "bg-secondary" : ""}`}>
                {tab.icon}
              </div>
              <span className="font-bold text-[14px]">{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

function GreenHeader({ title, subtitle, onBack, children }: {
  title: string; subtitle?: string; onBack?: () => void; children?: React.ReactNode;
}) {
  return (
    <div className="agrismart-header px-5 pt-12 pb-6">
      <div className="flex items-center gap-3 mb-1">
        {onBack && (
          <button onClick={onBack} aria-label="Retour" className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center text-white">
            <ArrowLeft size={18} />
          </button>
        )}
        <div className="flex-1">
          <h1 className="text-white text-xl font-extrabold">{title}</h1>
          {subtitle && <p className="text-green-200 text-xs font-medium mt-0.5">{subtitle}</p>}
        </div>
      </div>
      {children}
    </div>
  );
}

function StepBar({ step, total }: { step: number; total: number }) {
  return (
    <div role="progressbar" aria-label="Progression du formulaire" aria-valuemin={1} aria-valuemax={total} aria-valuenow={step} className="px-5 mt-5 flex gap-2">
      {Array.from({ length: total }).map((_, i) => (
        <div key={i} className={`flex-1 h-1.5 rounded-full ${i < step ? "bg-primary" : "bg-muted"}`} />
      ))}
    </div>
  );
}

// Only the crops with thresholds in config/crop-thresholds.json can be chosen for now.
const plotCrops = supportedCrops;
const plotSoils = ["Limoneux", "Sableux", "Argileux", "À dominante limoneuse", "Tourbeux", "Calcaire", "Sol noir argileux", "Latérite rouge", "Autre sol"];
const plotSteps = ["Identification", "Culture et sol", "Récapitulatif"];

function normalizePlotName(name: string) {
  return name.trim().normalize("NFC").toLocaleLowerCase("fr-FR");
}

function formatPlotArea(area: number) {
  return `${area.toLocaleString("fr-FR", { maximumFractionDigits: 3 })} ha`;
}

function FieldWizard({ onClose, onSave }: { onClose: () => void; onSave: (plot: Plot) => Promise<void> }) {
  const { fieldNames } = useContext(FieldContext);
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState({ name: "", area: "", crop: "", soil: "" });
  const [errors, setErrors] = useState<Partial<Record<keyof typeof draft, string>>>({});
  const [saveError, setSaveError] = useState(false);
  const [saving, setSaving] = useState(false);
  const inProgress = useRef(false);
  const stepHeading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { stepHeading.current?.focus({ preventScroll: true }); }, [step]);
  const area = draft.area.trim() ? Number(draft.area.trim().replace(",", ".")) : null;

  const change = (key: keyof typeof draft) => (value: string) => {
    setDraft((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  };

  function back() {
    if (inProgress.current) return;
    setErrors({});
    setSaveError(false);
    if (step === 0) onClose();
    else {
      setStep(step - 1);
      window.scrollTo(0, 0);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inProgress.current) return;
    const issues: typeof errors = {};
    if (step === 0) {
      const normalizedName = normalizePlotName(draft.name);
      if (!normalizedName) issues.name = "Saisis le nom de la parcelle.";
      else if (fieldNames.some((name) => normalizePlotName(name) === normalizedName)) issues.name = "Ce nom de parcelle existe déjà.";
      if (area !== null && (!/^\d+(?:[.,]\d{1,3})?$/.test(draft.area.trim()) || !Number.isFinite(area) || area <= 0)) {
        issues.area = "Saisis une superficie positive, par exemple 2,5.";
      }
    }
    if (step === 1 && !draft.crop) issues.crop = "Sélectionne une culture.";
    setErrors(issues);
    if (Object.keys(issues).length) return;
    if (step < plotSteps.length - 1) {
      setStep(step + 1);
      window.scrollTo(0, 0);
      return;
    }

    inProgress.current = true;
    setSaving(true);
    setSaveError(false);
    try {
      await onSave({ name: draft.name.trim(), area, crop: draft.crop, soil: draft.soil });
    } catch {
      setSaveError(true);
    } finally {
      inProgress.current = false;
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-background pb-8">
      <GreenHeader title="Nouvelle parcelle" subtitle={`Étape ${step + 1} sur ${plotSteps.length}`} onBack={saving ? undefined : back} />
      <StepBar step={step + 1} total={plotSteps.length} />
      <form noValidate onSubmit={submit} className="px-4 pt-5 flex flex-col gap-4">
        <Card className="p-4 flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-secondary text-primary flex items-center justify-center shrink-0">
              {step === 0 ? <MapPin size={21} /> : step === 1 ? <Sprout size={21} /> : <CheckCircle2 size={21} />}
            </div>
            <h2 ref={stepHeading} tabIndex={-1} className="text-lg font-extrabold outline-none">{plotSteps[step]}</h2>
          </div>
          {step === 0 && (
            <>
              <InputField label="Nom de la parcelle" value={draft.name} onChange={change("name")} placeholder="Ex. Champ des manguiers" required error={errors.name} />
              <InputField label="Superficie en hectares (facultatif)" value={draft.area} onChange={change("area")} placeholder="Ex. 2,5" inputMode="decimal" error={errors.area} />
            </>
          )}
          {step === 1 && (
            <>
              <SelectField label="Culture" value={draft.crop} onChange={change("crop")} options={plotCrops} placeholder="Choisir une culture" required error={errors.crop} />
              <SelectField label="Type de sol (facultatif)" value={draft.soil} onChange={change("soil")} options={plotSoils} placeholder="Non renseigné" />
            </>
          )}
          {step === 2 && (
            <dl className="divide-y divide-border">
              {[["Parcelle", draft.name.trim()], ["Superficie", area === null ? "Non renseignée" : formatPlotArea(area)], ["Culture", draft.crop], ["Type de sol", draft.soil || "Non renseigné"]].map(([label, value]) => (
                <div key={label} className="flex items-start justify-between gap-3 py-2.5 text-sm">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="font-bold text-right break-words min-w-0">{value}</dd>
                </div>
              ))}
            </dl>
          )}
        </Card>
        {saveError && <p role="alert" className="text-sm text-destructive">La parcelle n’a pas pu être enregistrée. Réessaie.</p>}
        <PrimaryButton type="submit" disabled={saving}>
          {saving ? "Enregistrement…" : step === 2 ? "Créer la parcelle" : "Continuer"}
          {step < 2 && <ChevronRight size={18} />}
        </PrimaryButton>
        <button type="button" onClick={back} disabled={saving} className="min-h-11 text-sm font-bold text-primary disabled:opacity-50">
          {step === 0 ? "Annuler" : "Étape précédente"}
        </button>
      </form>
    </div>
  );
}

// ─── Screen 1: Login ──────────────────────────────────────────────────────────

function LoginScreen({ onNav }: { onNav: (s: Screen) => void }) {
  const [phone, setPhone] = useState("9876543210");
  const [pw, setPw] = useState("••••••••");
  const [showPw, setShowPw] = useState(false);

  return (
    <div className="min-h-screen flex flex-col">
      <div className="agrismart-header pt-8 pb-5 sm:pt-16 sm:pb-8 flex flex-col items-center">
        <AppLogo size="lg" />
        <h1 className="mt-3 sm:mt-4 text-3xl font-extrabold text-white tracking-tight">AgriSmart</h1>
        <p className="text-green-200 text-xs font-semibold mt-1 tracking-widest uppercase">Assistant agricole</p>
        <p className="text-green-100 text-sm mt-2">Agriculture de précision</p>
      </div>

      <div className="flex-1 bg-background px-6 pt-4 sm:pt-6 pb-8">
        <h2 className="text-xl font-extrabold text-foreground">Bienvenue</h2>
        <p className="text-sm text-muted-foreground mb-4 sm:mb-6 mt-1">Connecte-toi pour suivre ton exploitation</p>

        <div className="flex flex-col gap-3 sm:gap-4">
          <InputField label="Numéro de téléphone" type="tel" value={phone} onChange={setPhone} placeholder="+226 06 12 34 56" />
          <InputField label="Mot de passe" type={showPw ? "text" : "password"} value={pw} onChange={setPw} placeholder="Ton mot de passe"
            rightEl={<button onClick={() => setShowPw(!showPw)} aria-label={showPw ? "Masquer le mot de passe" : "Afficher le mot de passe"} className="text-muted-foreground">{showPw ? <EyeOff size={18} /> : <Eye size={18} />}</button>} />
        </div>

        <button className="mt-2 sm:mt-3 text-sm text-primary font-bold ml-auto block">Mot de passe oublié ?</button>

        <div className="mt-4 sm:mt-6 flex flex-col gap-3">
          <PrimaryButton onClick={() => onNav("home")}>Se connecter</PrimaryButton>
          <PrimaryButton variant="outline" onClick={() => onNav("signup-phone")}>Créer un compte</PrimaryButton>
        </div>

        <p className="mt-4 sm:mt-6 text-center text-xs text-muted-foreground">
          En continuant, tu acceptes nos <span className="text-primary font-bold">conditions d’utilisation et notre politique de confidentialité.</span>
        </p>
      </div>
    </div>
  );
}

// ─── Screen 2: Signup Phone ───────────────────────────────────────────────────

function SignupPhoneScreen({ onNav }: { onNav: (s: Screen) => void }) {
  const [phone, setPhone] = useState("");
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <GreenHeader title="Créer un compte" subtitle="Étape 1 sur 3 · Vérification du téléphone" onBack={() => onNav("login")} />
      <StepBar step={1} total={3} />
      <div className="flex-1 px-5 pt-8 flex flex-col gap-6">
        <div className="flex flex-col items-center text-center gap-2">
          <div className="w-16 h-16 rounded-full bg-secondary flex items-center justify-center"><Leaf size={32} className="text-primary" /></div>
          <h2 className="text-lg font-extrabold text-foreground">Saisis ton numéro</h2>
          <p className="text-sm text-muted-foreground">Un code à 6 chiffres te sera envoyé pour vérifier ton numéro.</p>
        </div>
        <InputField label="Numéro de téléphone" type="tel" value={phone} onChange={setPhone} placeholder="+226 06 12 34 56" />
        <PrimaryButton disabled={phone.length < 10} onClick={() => onNav("signup-otp")}>Envoyer le code</PrimaryButton>
      </div>
    </div>
  );
}

// ─── Screen 3: OTP Verification ───────────────────────────────────────────────

function SignupOTPScreen({ onNav }: { onNav: (s: Screen) => void }) {
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const refs = useRef<(HTMLInputElement | null)[]>([]);

  function handleInput(i: number, val: string) {
    if (!/^\d?$/.test(val)) return;
    const next = [...otp]; next[i] = val; setOtp(next);
    if (val && i < 5) refs.current[i + 1]?.focus();
  }
  function handleBackspace(i: number, e: React.KeyboardEvent) {
    if (e.key === "Backspace" && !otp[i] && i > 0) refs.current[i - 1]?.focus();
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <GreenHeader title="Vérifier le code" subtitle="Étape 2 sur 3 · Code de vérification" onBack={() => onNav("signup-phone")} />
      <StepBar step={2} total={3} />
      <div className="flex-1 px-5 pt-8 flex flex-col gap-6">
        <div className="flex flex-col items-center text-center gap-2">
          <div className="w-16 h-16 rounded-full bg-secondary flex items-center justify-center"><CheckCircle2 size={32} className="text-primary" /></div>
          <h2 className="text-lg font-extrabold text-foreground">Code envoyé !</h2>
          <p className="text-sm text-muted-foreground">Code à 6 chiffres envoyé au <span className="font-bold text-foreground">+226 06 12 34 56</span></p>
        </div>
        <div className="flex gap-2.5 justify-center">
          {otp.map((digit, i) => (
            <input key={i} ref={(el) => { refs.current[i] = el; }} type="text" inputMode="numeric" maxLength={1} value={digit}
              onChange={(e) => handleInput(i, e.target.value)} onKeyDown={(e) => handleBackspace(i, e)}
              className={`flex-1 min-w-0 max-w-12 h-14 text-center text-2xl font-extrabold border-2 rounded-xl focus:outline-none transition-all ${digit ? "border-primary bg-secondary text-primary" : "border-border bg-white"}`} />
          ))}
        </div>
        <p className="text-center text-sm text-muted-foreground">
          Tu n’as rien reçu ? <button className="text-primary font-bold">Renvoyer le code</button>
        </p>
        <PrimaryButton disabled={!otp.every((d) => d)} onClick={() => onNav("signup-form")}>Vérifier et continuer</PrimaryButton>
      </div>
    </div>
  );
}

// ─── Screen 4: Farmer Registration ───────────────────────────────────────────

function FarmerRegScreen({ onNav }: { onNav: (s: Screen) => void }) {
  const [f, setF] = useState({
    fullName: "", mobile: "9876543210", email: "",
    village: "", district: "", state: "",
    farmName: "", fieldName: "", area: "",
    soilType: "Limoneux", crop: "Maïs",
  });
  const set = (k: keyof typeof f) => (v: string) => setF((p) => ({ ...p, [k]: v }));

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <GreenHeader title="Inscription de l’agriculteur" subtitle="Étape 3 sur 3 · Configuration du profil" onBack={() => onNav("signup-otp")} />
      <StepBar step={3} total={3} />
      <div className="flex-1 overflow-y-auto px-5 pt-5 pb-24 flex flex-col gap-4">
        <Card className="p-4">
          <p className="text-[14px] font-extrabold text-primary uppercase tracking-widest mb-3">Informations personnelles</p>
          <div className="flex flex-col gap-3">
            <InputField label="Nom complet" value={f.fullName} onChange={set("fullName")} placeholder="Nignan Abdoul Rafic" />
            <InputField label="Numéro de téléphone" value={f.mobile} readOnly />
            <InputField label="Adresse e-mail" type="email" value={f.email} onChange={set("email")} placeholder="agriculteur@example.com" />
          </div>
        </Card>
        <Card className="p-4">
          <p className="text-[14px] font-extrabold text-primary uppercase tracking-widest mb-3">Adresse</p>
          <div className="flex flex-col gap-3">
            <InputField label="Village" value={f.village} onChange={set("village")} placeholder="Sundarpur" />
            <InputField label="District" value={f.district} onChange={set("district")} placeholder="Nalgonda" />
            <InputField label="État" value={f.state} onChange={set("state")} placeholder="Telangana" />
          </div>
        </Card>
        <Card className="p-4">
          <p className="text-[14px] font-extrabold text-primary uppercase tracking-widest mb-3">Informations sur l’exploitation</p>
          <div className="flex flex-col gap-3">
            <InputField label="Nom de l’exploitation" value={f.farmName} onChange={set("farmName")} placeholder="Ferme de la Vallée verte" />
            <InputField label="Nom de la parcelle" value={f.fieldName} onChange={set("fieldName")} placeholder="Parcelle Nord" />
            <InputField label="Superficie de la parcelle (acres)" type="number" value={f.area} onChange={set("area")} placeholder="2.5" />
            <SelectField label="Type de sol" value={f.soilType} onChange={set("soilType")} options={["Limoneux","Sableux","Argileux","À dominante limoneuse","Tourbeux","Calcaire","Sol noir argileux","Latérite rouge"]} />
            <SelectField label="Culture préférée" value={f.crop} onChange={set("crop")} options={supportedCrops} />
          </div>
        </Card>
        <PrimaryButton onClick={() => onNav("home")}>Enregistrer et démarrer</PrimaryButton>
      </div>
    </div>
  );
}

// ─── Screen 5: Home Dashboard ─────────────────────────────────────────────────

function HomeScreen({ onNav }: { onNav: (s: Screen) => void }) {
  const { device, source, connecting: isConnecting, saving, error: deviceError, problem: sensorProblem, connect, setMode: setDeviceState, refresh: refreshSensor } = useDevice();
  // "Connected" means real sensor readings; before that the values are simulated.
  const isConnected = source === "sensor";
  const isOffline = isConnected && !!sensorProblem;
  const [syncing, setSyncing] = useState(false);
  const [dismissedAlert, setDismissedAlert] = useState<string | null>(null);
  const { field, setField, fieldNames } = useContext(FieldContext);
  const status = useFieldStatus();
  const deviceState = device?.mode;
  const sensors = device?.sensors ?? { N: 0, P: 0, K: 0, moisture: 0, EC: 0, temperature: 0 };
  const lastUpdated = device ? new Date(device.updatedAt) : null;

  // Moisture and temperature show the averaged values the levels come from.
  // The other variables are hidden for now (no sensor for them yet).
  const sensorCards = [
    { label: "Azote (N)", value: sensors.N, unit: "mg/kg", icon: <FlaskConical size={16} />, level: null, visible: false, color: "text-blue-600", bg: "bg-blue-50" },
    { label: "Phosphore (P)", value: sensors.P, unit: "mg/kg", icon: <Zap size={16} />, level: null, visible: false, color: "text-purple-600", bg: "bg-purple-50" },
    { label: "Potassium (K)", value: sensors.K, unit: "mg/kg", icon: <Sprout size={16} />, level: null, visible: false, color: "text-green-700", bg: "bg-green-50" },
    { label: "Humidité du sol", value: status.readings?.moisture ?? sensors.moisture, unit: "%", icon: <Droplets size={16} />, level: status.levels?.moisture ?? null, visible: true, color: "text-cyan-600", bg: "bg-cyan-50" },
    { label: "Conductivité électrique", value: sensors.EC, unit: "dS/m", icon: <Wifi size={16} />, level: null, visible: false, color: "text-orange-600", bg: "bg-orange-50" },
    { label: "Température", value: status.readings?.temperature ?? sensors.temperature, unit: "°C", icon: <Thermometer size={16} />, level: status.levels?.temperature ?? null, visible: true, color: "text-red-500", bg: "bg-red-50" },
  ];

  const alertTitles: Record<Variable, string> = { moisture: "Alerte d’humidité", temperature: "Alerte de température" };
  const alerts = status.levels
    ? (["moisture", "temperature"] as const).flatMap((variable) => {
        const level = status.levels![variable];
        return level === "good" ? [] : [{ variable, title: alertTitles[variable], message: levelMessages[variable][level] }];
      })
    : [];
  // Closing the banner hides this alert only; a different alert shows again.
  const alertKey = alerts.length ? `${field}|${alerts.map((a) => a.message).join("|")}` : null;
  const showAlert = alertKey !== null && alertKey !== dismissedAlert;

  const score = 78;

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Header */}
      <div className="agrismart-header px-5 pt-12 pb-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-green-200 text-[14px] font-bold uppercase tracking-widest">Bonjour</p>
            <h1 className="text-white text-xl font-extrabold mt-0.5">Nignan Abdoul Rafic</h1>
          </div>
          <div className="flex items-center gap-2.5">
            <button onClick={() => setDismissedAlert(showAlert ? alertKey : null)} aria-label="Afficher ou masquer l’alerte" className="relative w-10 h-10 rounded-full bg-white/20 flex items-center justify-center text-white">
              <Bell size={20} />
              {alertKey && <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-accent" />}
            </button>
            <div className="w-10 h-10 rounded-full bg-white/20 border-2 border-white/40 flex items-center justify-center text-white font-extrabold text-sm">NR</div>
          </div>
        </div>
        {/* Field selector */}
        <div className="mt-4 relative">
          <select aria-label="Parcelle" value={field} onChange={(e) => setField(e.target.value)}
            className="w-full pl-4 pr-10 py-3 rounded-xl bg-white/20 text-white font-bold text-sm border border-white/30 appearance-none focus:outline-none">
            {fieldNames.map((f) => <option key={f} value={f} className="text-foreground bg-white">{f}</option>)}
          </select>
          <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-white pointer-events-none" />
        </div>
        <p className="mt-2 flex items-center gap-1.5 text-green-100 text-sm font-semibold">
          <Sprout size={15} /> Culture : <span className="text-white font-bold">{status.crop ?? "Non renseignée"}</span>
        </p>
      </div>

      <div className="px-4 pt-4 flex flex-col gap-4">
        {/* Alert: built from the same levels as the badges and the voice report */}
        {showAlert && (
          <Card className="p-3 border-l-4 border-amber-400 bg-amber-50 !border-amber-200">
            <div className="flex gap-2">
              <AlertTriangle size={16} className="text-amber-600 shrink-0 mt-0.5" />
              <div className="flex-1 flex flex-col gap-1.5">
                {alerts.map((alert) => (
                  <div key={alert.variable}>
                    <p className="text-xs font-bold text-amber-800">{alert.title} · {field}</p>
                    <p className="text-[14px] text-amber-700 mt-0.5">{alert.message}</p>
                  </div>
                ))}
              </div>
              <button onClick={() => setDismissedAlert(alertKey)} aria-label="Fermer l’alerte" className="text-amber-500 shrink-0"><X size={14} /></button>
            </div>
          </Card>
        )}
        {!status.supported && (
          <Card className="p-3 bg-muted/40">
            <p className="text-[14px] text-muted-foreground">Les seuils ne sont pas encore définis pour cette culture. Les mesures s’affichent sans évaluation.</p>
          </Card>
        )}

        {/* IoT Device Card */}
        <Card className="p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              {isConnected ? <BluetoothConnected size={20} className="text-primary" /> : <Bluetooth size={20} className="text-muted-foreground" />}
              <span className="text-sm font-extrabold text-foreground">Capteur de terrain</span>
            </div>
            <div className="flex items-center gap-2">
              {isConnected && (
                <div className="flex items-center gap-1 text-xs">
                  <Battery size={14} className="text-green-600" />
                  <span className="font-bold text-green-600">78%</span>
                </div>
              )}
              <span className={`text-[14px] font-bold px-2.5 py-1 rounded-full ${isOffline ? "bg-amber-100 text-amber-700" : isConnected ? "bg-emerald-100 text-emerald-700" : isConnecting ? "bg-amber-100 text-amber-700" : "bg-sky-100 text-sky-700"}`}>
                {isOffline ? "Hors ligne" : isConnected ? "Connecté" : isConnecting ? "Connexion…" : "Simulation"}
              </span>
            </div>
          </div>
          <p className="text-[14px] text-muted-foreground font-mono mb-3">ID : <span className="font-bold text-foreground">AGS-2024-BT-7742</span></p>

          {!isConnected && !isConnecting && (
            <button onClick={connect} className="w-full py-3 rounded-xl bg-primary text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md hover:bg-green-700 active:scale-95 transition-all">
              <Bluetooth size={18} /> Connecter le capteur
            </button>
          )}
          {isConnecting && (
            <div className="flex items-center justify-center gap-2 py-3 text-sm text-amber-600 font-bold">
              <div className="w-4 h-4 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
              Recherche du capteur…
            </div>
          )}
          {deviceError && <p role="alert" className="mb-2 text-xs text-destructive">Impossible d’enregistrer l’état du capteur. Réessaie.</p>}
          {sensorProblem && !isConnecting && (
            <p role="alert" className="mt-2 mb-2 text-xs text-amber-700">{sensorProblem}{isConnected ? " Les dernières mesures reçues restent affichées." : " Les valeurs affichées restent simulées."}</p>
          )}
          {(
            <div className="flex flex-col gap-2.5 mt-3">
              <div className="grid grid-cols-3 min-[380px]:grid-cols-5 gap-1.5">
                {[
                  { label: "Lancer", icon: <Play size={14} />, action: () => setDeviceState("running"), active: deviceState === "running" },
                  { label: "Pause", icon: <Pause size={14} />, action: () => setDeviceState("paused"), active: deviceState === "paused" },
                  { label: "Arrêter", icon: <Square size={14} />, action: () => setDeviceState("stopped"), active: deviceState === "stopped" },
                  { label: "Mesurer", icon: <RefreshCw size={14} />, action: refreshSensor, active: false },
                  { label: "Synchro", icon: <CloudUpload size={14} />, action: () => { setSyncing(true); setTimeout(() => setSyncing(false), 2000); }, active: syncing },
                ].map(({ label, icon, action, active }) => (
                  <button key={label} onClick={action} disabled={saving || (label === "Synchro" && syncing)}
                    className={`flex flex-col items-center justify-center gap-1 min-h-12 py-2 rounded-xl text-[13px] leading-tight font-bold transition-all active:scale-95 ${active ? "bg-primary text-white shadow" : "bg-secondary text-primary hover:bg-green-100"}`}>
                    {label === "Synchro" && syncing ? <div className="w-3.5 h-3.5 border-2 border-green-300 border-t-white rounded-full animate-spin" /> : icon}
                    {label}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[14px] text-muted-foreground">
                <span>État : <span className={`font-bold ${deviceState === "running" ? "text-green-600" : deviceState === "paused" ? "text-amber-600" : "text-red-500"}`}>{{ running: "En cours", paused: "En pause", stopped: "Arrêté" }[deviceState ?? "stopped"]}</span></span>
                <span className="flex items-center gap-1"><Cloud size={11} /> {syncing ? "Synchronisation…" : "Synchronisé"}</span>
              </div>
            </div>
          )}
        </Card>

        {/* Live Sensors (simulated until the sensor is connected) */}
        {(
          <>
            <div className="flex items-center justify-between px-1">
              <h2 className="text-sm font-extrabold text-foreground">{isConnected ? "Mesures en direct" : "Mesures simulées"}</h2>
              <div className="flex items-center gap-1 text-[14px] text-muted-foreground">
                {deviceState === "running" && !isOffline && <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />}
                <span>{lastUpdated?.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {sensorCards.filter((s) => s.visible).map(({ visible: _visible, ...s }) => <SensorCard key={s.label} {...s} />)}
            </div>

            {/* Soil Health Score */}
            <Card className="p-4 bg-gradient-to-r from-green-700 to-green-500 !border-0">
              <div className="flex items-center gap-4">
                <div className="relative w-16 h-16 shrink-0">
                  <svg viewBox="0 0 56 56" className="w-16 h-16 -rotate-90">
                    <circle cx="28" cy="28" r="22" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="5" />
                    <circle cx="28" cy="28" r="22" fill="none" stroke="white" strokeWidth="5"
                      strokeDasharray={`${2 * Math.PI * 22 * score / 100} ${2 * Math.PI * 22}`} strokeLinecap="round" />
                  </svg>
                  <span className="absolute inset-0 flex items-center justify-center text-white text-lg font-extrabold rotate-90">{score}</span>
                </div>
                <div>
                  <p className="text-white font-extrabold text-base">Indice de santé du sol</p>
                  <p className="text-green-200 text-xs mt-0.5">Bon état · quelques ajustements nutritifs nécessaires</p>
                  <div className="flex gap-1.5 mt-2">
                    <span className="bg-white/20 text-white text-[14px] font-bold px-2 py-0.5 rounded-full">N : normal</span>
                    <span className="bg-amber-400/80 text-amber-900 text-[14px] font-bold px-2 py-0.5 rounded-full">P : faible</span>
                  </div>
                </div>
              </div>
            </Card>

            {/* Today's Recommendation */}
            <Card className="p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center">
                    <Lightbulb size={16} className="text-amber-600" />
                  </div>
                  <p className="text-sm font-extrabold text-foreground">Conseils du jour</p>
                </div>
                <span className="text-[14px] font-bold text-primary bg-secondary px-2 py-0.5 rounded-full">IA</span>
              </div>
              <div className="bg-green-50 rounded-xl p-3 flex flex-col gap-2">
                <div className="flex items-start gap-2">
                  <Sprout size={14} className="text-primary mt-0.5 shrink-0" />
                  <p className="text-xs text-foreground font-semibold">Applique du DAP (75 kg/ha) cette semaine pour augmenter le taux de phosphore.</p>
                </div>
                <div className="flex items-start gap-2">
                  <Droplets size={14} className="text-cyan-600 mt-0.5 shrink-0" />
                  <p className="text-xs text-foreground font-semibold">Réduis la fréquence d’irrigation. L’humidité est à 62 %.</p>
                </div>
              </div>
              <button onClick={() => onNav("fertilizer-rec")} className="mt-3 w-full py-2.5 rounded-xl bg-secondary text-primary text-sm font-bold flex items-center justify-center gap-1.5 hover:bg-green-100 transition-all">
                Voir tous les conseils <ChevronRight size={14} />
              </button>
            </Card>
          </>
        )}

      </div>

      <VoiceFAB />
      <BottomNav active="home" onNav={onNav} />
    </div>
  );
}

// ─── Screen 6: Fertilizer Recommendation ─────────────────────────────────────

function FertilizerRecScreen({ onNav }: { onNav: (s: Screen) => void }) {
  const [api, setApi] = useState("AgriSmart IA v2");
  const { field, setField, fieldNames } = useContext(FieldContext);
  const [loading, setLoading] = useState(false);
  const [shown, setShown] = useState(false);

  function retrieve() {
    setLoading(true); setShown(false);
    setTimeout(() => { setLoading(false); setShown(true); }, 2200);
  }

  return (
    <div className="min-h-screen bg-background pb-24">
      <GreenHeader title="Conseils de fertilisation" subtitle="Plan de fertilisation" onBack={() => onNav("advice")} />

      <div className="px-4 pt-4 flex flex-col gap-4">
        <Card className="p-4">
          <p className="text-[14px] font-extrabold text-primary uppercase tracking-widest mb-3">Paramètres de la demande</p>
          <div className="flex flex-col gap-3">
            <SelectField label="Modèle d’IA ou API" value={api} onChange={setApi} options={["AgriSmart IA v2", "Modèle des sols ICAR", "API de la FAO sur les nutriments"]} />
            <SelectField label="Parcelle" value={field} onChange={setField} options={fieldNames} />
          </div>
          <button onClick={retrieve} disabled={loading}
            className="mt-4 w-full py-4 rounded-xl bg-primary text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md hover:bg-green-700 active:scale-95 transition-all disabled:opacity-60">
            {loading ? <><div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />Analyse du sol…</> : <><Lightbulb size={18} />Obtenir un plan de fertilisation</>}
          </button>
        </Card>

        {shown && (
          <>
            {/* Soil Status */}
            <Card className="p-4">
              <p className="text-[14px] font-extrabold text-primary uppercase tracking-widest mb-3">État de santé du sol</p>
              <div className="grid grid-cols-3 gap-2 mb-3">
                {[
                  { label: "N", val: 187, unit: "mg/kg", status: "Normal", color: "text-green-700 bg-green-50" },
                  { label: "P", val: 42, unit: "mg/kg", status: "Faible", color: "text-red-600 bg-red-50" },
                  { label: "K", val: 156, unit: "mg/kg", status: "Normal", color: "text-green-700 bg-green-50" },
                ].map(({ label, val, unit, status, color }) => (
                  <div key={label} className={`rounded-xl p-3 flex flex-col items-center ${color}`}>
                    <span className="text-xl font-extrabold">{val}</span>
                    <span className="text-[14px] font-semibold opacity-70">{unit}</span>
                    <span className="text-[14px] font-bold mt-1">{label}: {status}</span>
                  </div>
                ))}
              </div>
              <div className="bg-amber-50 rounded-xl p-3 flex items-start gap-2">
                <AlertTriangle size={14} className="text-amber-600 shrink-0 mt-0.5" />
                <p className="text-[14px] text-amber-800 font-semibold">Le taux de phosphore est très faible. Un apport est recommandé avant le prochain arrosage.</p>
              </div>
            </Card>

            {/* Chemical Fertilizer */}
            <Card className="p-4">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-7 h-7 rounded-lg bg-blue-100 flex items-center justify-center"><FlaskConical size={14} className="text-blue-600" /></div>
                <p className="text-sm font-extrabold text-foreground">Engrais minéraux</p>
              </div>
              {[
                { name: "DAP (18-46-0)", qty: "75 kg/ha", purpose: "Apport en phosphore" },
                { name: "Urée (46-0-0)", qty: "50 kg/ha", purpose: "Complément d’azote" },
                { name: "MOP (0-0-60)", qty: "40 kg/ha", purpose: "Équilibre du potassium" },
              ].map((item) => (
                <div key={item.name} className="flex items-center gap-3 py-2.5 border-b border-border last:border-0">
                  <div className="flex-1">
                    <p className="text-sm font-bold text-foreground">{item.name}</p>
                    <p className="text-[14px] text-muted-foreground">{item.purpose}</p>
                  </div>
                  <span className="text-xs font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-full">{item.qty}</span>
                </div>
              ))}
              <button className="mt-3 w-full py-3 rounded-xl bg-blue-600 text-white font-bold text-sm flex items-center justify-center gap-2 active:scale-95 transition-all">
                <ShoppingBag size={16} /> Appliquer le plan minéral
              </button>
            </Card>

            {/* Bio Fertilizer */}
            <Card className="p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-green-100 flex items-center justify-center"><TreePine size={14} className="text-green-700" /></div>
                  <p className="text-sm font-extrabold text-foreground">Biofertilisants</p>
                </div>
                <div className="flex gap-1.5">
                  <span className="text-[14px] font-bold bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full">Écologique</span>
                  <span className="text-[14px] font-bold bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">Recommandé</span>
                </div>
              </div>
              {[
                { name: "Lombricompost", qty: "2 t/ha", note: "Améliore la structure du sol" },
                { name: "Culture de rhizobium", qty: "200 g pour 10 kg de semences", note: "Fixation de l’azote" },
                { name: "Bactéries solubilisatrices du phosphate (PSB)", qty: "5 kg/ha", note: "Disponibilité du phosphore" },
              ].map((item) => (
                <div key={item.name} className="flex items-start gap-3 py-2.5 border-b border-border last:border-0">
                  <Recycle size={14} className="text-green-600 mt-0.5 shrink-0" />
                  <div className="flex-1">
                    <p className="text-sm font-bold text-foreground">{item.name}</p>
                    <p className="text-[14px] text-muted-foreground">{item.note}</p>
                  </div>
                  <span className="text-xs font-bold text-green-700 bg-green-50 px-2 py-0.5 rounded-full text-right leading-tight">{item.qty}</span>
                </div>
              ))}
              <button className="mt-3 w-full py-3 rounded-xl border-2 border-green-600 text-green-700 font-bold text-sm flex items-center justify-center gap-2 active:scale-95 transition-all">
                <CheckCircle2 size={16} /> Choisir le plan biologique
              </button>
            </Card>

            {/* Micronutrients */}
            <Card className="p-4">
              <p className="text-[14px] font-extrabold text-primary uppercase tracking-widest mb-3">Apport en oligo-éléments</p>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { name: "Zinc", dose: "25 kg/ha", status: "Faible" },
                  { name: "Bore", dose: "1 kg/ha", status: "Normal" },
                  { name: "Fer", dose: "5 kg/ha", status: "Faible" },
                ].map(({ name, dose, status }) => (
                  <div key={name} className={`rounded-xl p-2.5 flex flex-col items-center border ${status === "Faible" ? "border-red-200 bg-red-50" : "border-green-100 bg-green-50"}`}>
                    <span className="text-sm font-extrabold text-foreground">{name}</span>
                    <span className="text-[14px] text-muted-foreground mt-0.5">{dose}</span>
                    <span className={`text-[14px] font-bold mt-1 ${status === "Faible" ? "text-red-600" : "text-green-700"}`}>{status}</span>
                  </div>
                ))}
              </div>
            </Card>

            {/* Usage Instructions */}
            <Card className="p-4">
              <p className="text-[14px] font-extrabold text-primary uppercase tracking-widest mb-3">Conseils d’application</p>
              {[
                "Épands le DAP avant le semis, puis incorpore-le au sol.",
                "Applique l’urée en deux fois, au semis puis 30 jours plus tard.",
                "Applique le lombricompost 15 jours avant le semis.",
                "Évite d’appliquer les engrais sur un sol saturé d’eau.",
              ].map((t, i) => (
                <div key={i} className="flex items-start gap-2 mb-2 last:mb-0">
                  <span className="w-5 h-5 rounded-full bg-primary text-white text-[14px] font-extrabold flex items-center justify-center shrink-0">{i + 1}</span>
                  <p className="text-xs text-foreground">{t}</p>
                </div>
              ))}
            </Card>

            <button className="w-full py-4 rounded-xl bg-gradient-to-r from-green-700 to-green-500 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg active:scale-95 transition-all">
              <Volume2 size={18} /> Guide audio
            </button>
          </>
        )}
      </div>

      <VoiceFAB />
      <BottomNav active="recommendations" onNav={onNav} />
    </div>
  );
}

// ─── Screen 7: Crop Recommendation ───────────────────────────────────────────

function CropRecScreen({ onNav }: { onNav: (s: Screen) => void }) {
  const { field, setField, fieldNames } = useContext(FieldContext);
  const [loading, setLoading] = useState(false);
  const [shown, setShown] = useState(false);

  function retrieve() {
    setLoading(true); setShown(false);
    setTimeout(() => { setLoading(false); setShown(true); }, 2000);
  }

  const crops = [
    { name: "Blé", season: "Rabi", cost: "₹18,000", yield: "4,2 t/ha", profit: "₹34,000", confidence: 91, primary: true },
    { name: "Orge", season: "Rabi", cost: "₹14,000", yield: "3,5 t/ha", profit: "₹24,000", confidence: 84, primary: false },
    { name: "Moutarde", season: "Rabi", cost: "₹12,000", yield: "1,8 t/ha", profit: "₹21,000", confidence: 76, primary: false },
  ];

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="agrismart-header px-5 pt-12 pb-6">
        <h1 className="text-white text-xl font-extrabold">Conseils de culture</h1>
        <p className="text-green-200 text-xs mt-1">Cultures les mieux adaptées à ton sol</p>
      </div>

      <div className="px-4 pt-4 flex flex-col gap-4">
        <Card className="p-4">
          <div className="flex flex-col gap-3">
            <SelectField label="Type de recommandation" value="Conseils de culture" onChange={() => {}} options={["Conseils de culture", "Conseils de fertilisation"]} />
            <SelectField label="Parcelle" value={field} onChange={setField} options={fieldNames} />
          </div>
          <button onClick={retrieve} disabled={loading}
            className="mt-4 w-full py-4 rounded-xl bg-primary text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md hover:bg-green-700 active:scale-95 transition-all disabled:opacity-60">
            {loading ? <><div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />Analyse en cours…</> : <><Sprout size={18} />Obtenir des conseils de culture</>}
          </button>
        </Card>

        {shown && (
          <>
            <div className="flex items-center gap-2 px-1">
              <div className="w-1 h-5 rounded-full bg-primary" />
              <p className="text-sm font-extrabold text-foreground">Cultures recommandées</p>
            </div>

            {crops.map((crop) => (
              <Card key={crop.name} className={`p-4 ${crop.primary ? "border-primary/30 bg-green-50/50" : ""}`}>
                <div className="flex items-start gap-3">
                  {/* Crop image placeholder */}
                  <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-green-200 to-green-400 flex items-center justify-center shrink-0 overflow-hidden">
                    <Wheat size={28} className="text-green-800" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-extrabold text-foreground">{crop.name}</h3>
                      {crop.primary && <span className="text-[14px] font-bold bg-primary text-white px-2 py-0.5 rounded-full">Meilleur choix</span>}
                    </div>
                    <p className="text-[14px] text-muted-foreground font-semibold">{crop.season} Saison</p>
                    <div className="mt-2 grid grid-cols-3 gap-1.5">
                      {[
                        { icon: <DollarSign size={10} />, label: "Coût", val: crop.cost },
                        { icon: <TrendingUp size={10} />, label: "Rendement", val: crop.yield },
                        { icon: <BarChart2 size={10} />, label: "Bénéfice", val: crop.profit },
                      ].map(({ icon, label, val }) => (
                        <div key={label} className="bg-white rounded-lg p-1.5 border border-border">
                          <div className="flex items-center gap-1 text-muted-foreground mb-0.5">{icon}<span className="text-[12px] font-bold uppercase">{label}</span></div>
                          <p className="text-[14px] font-extrabold text-foreground leading-tight">{val}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Confidence */}
                <div className="mt-3 flex items-center gap-2">
                  <div className="flex-1 h-2 bg-muted rounded-full">
                    <div className="h-full bg-primary rounded-full" style={{ width: `${crop.confidence}%` }} />
                  </div>
                  <span className="text-xs font-extrabold text-primary">{crop.confidence}% de compatibilité</span>
                </div>

                <div className="mt-3 flex gap-2">
                  <button onClick={() => onNav("crop-details")}
                    className="flex-1 py-2.5 rounded-xl border-2 border-primary text-primary font-bold text-xs flex items-center justify-center gap-1 hover:bg-secondary transition-all active:scale-95">
                    <Info size={13} /> Voir les détails
                  </button>
                  <button className="flex-1 py-2.5 rounded-xl bg-primary text-white font-bold text-xs flex items-center justify-center gap-1 shadow-md hover:bg-green-700 transition-all active:scale-95">
                    <Play size={13} /> Démarrer la culture
                  </button>
                </div>
              </Card>
            ))}

            {/* Alternative crops */}
            <Card className="p-4">
              <p className="text-[14px] font-extrabold text-primary uppercase tracking-widest mb-3">Autres cultures possibles</p>
              {[
                { name: "Pois chiche", score: 68 },
                { name: "Lentille", score: 63 },
                { name: "Tournesol", score: 58 },
              ].map(({ name, score }) => (
                <div key={name} className="flex items-center gap-3 py-2 border-b border-border last:border-0">
                  <div className="w-7 h-7 rounded-lg bg-secondary flex items-center justify-center"><Leaf size={13} className="text-primary" /></div>
                  <span className="flex-1 text-sm font-semibold text-foreground">{name}</span>
                  <div className="flex items-center gap-2 w-24">
                    <div className="flex-1 h-1.5 bg-muted rounded-full">
                      <div className="h-full bg-primary rounded-full" style={{ width: `${score}%` }} />
                    </div>
                    <span className="text-[14px] font-bold text-muted-foreground w-8 text-right">{score}%</span>
                  </div>
                </div>
              ))}
            </Card>
          </>
        )}
      </div>

      <VoiceFAB />
      <BottomNav active="recommendations" onNav={onNav} />
    </div>
  );
}

// ─── Screen 8: Crop Details ───────────────────────────────────────────────────

function CropDetailsScreen({ onNav }: { onNav: (s: Screen) => void }) {
  return (
    <div className="min-h-screen bg-background pb-10">
      {/* Hero image */}
      <div className="relative h-52 agrismart-header overflow-hidden flex items-end">
        <div className="absolute inset-0 flex items-center justify-center opacity-20">
          <Wheat size={120} className="text-white" />
        </div>
        <button onClick={() => onNav("crop-rec")} aria-label="Retour" className="absolute top-12 left-4 w-10 h-10 rounded-full bg-black/30 flex items-center justify-center text-white">
          <ArrowLeft size={20} />
        </button>
        <div className="relative px-5 pb-5 w-full">
          <div className="flex items-end justify-between">
            <div>
              <h1 className="text-white text-3xl font-extrabold">Blé</h1>
              <p className="text-green-200 text-sm font-semibold">Triticum aestivum · Saison de rabi</p>
            </div>
            <span className="bg-primary text-white text-xs font-bold px-3 py-1.5 rounded-full shadow">91 % de compatibilité</span>
          </div>
        </div>
      </div>

      <div className="px-4 pt-5 flex flex-col gap-4">
        {/* Key stats */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { icon: <Clock size={18} />, label: "Durée", val: "120 jours", color: "text-blue-600 bg-blue-50" },
            { icon: <DollarSign size={18} />, label: "Coût des intrants", val: "₹18,000", color: "text-orange-600 bg-orange-50" },
            { icon: <TrendingUp size={18} />, label: "Bénéfice estimé", val: "₹34,000", color: "text-green-700 bg-green-50" },
          ].map(({ icon, label, val, color }) => (
            <Card key={label} className="p-3 flex flex-col items-center text-center gap-1">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${color}`}>{icon}</div>
              <p className="text-[14px] text-muted-foreground font-semibold">{label}</p>
              <p className="text-xs font-extrabold text-foreground">{val}</p>
            </Card>
          ))}
        </div>

        {/* Benefits */}
        <Card className="p-4">
          <p className="text-[14px] font-extrabold text-primary uppercase tracking-widest mb-3">Avantages de la culture</p>
          {[
            "Forte demande · prix de soutien garanti de 2 200 ₹/quintal",
            "Adapté aux sols limoneux contenant 187 mg/kg d’azote",
            "Moins gourmand en eau que le riz",
            "Peut être associé à la moutarde pour améliorer le rendement",
          ].map((b, i) => (
            <div key={i} className="flex items-start gap-2 mb-2 last:mb-0">
              <Star size={13} className="text-amber-500 shrink-0 mt-0.5" fill="currentColor" />
              <p className="text-xs text-foreground">{b}</p>
            </div>
          ))}
        </Card>

        {/* Expected yield */}
        <Card className="p-4">
          <p className="text-[14px] font-extrabold text-primary uppercase tracking-widest mb-3">Estimation du rendement</p>
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className="text-3xl font-extrabold text-foreground">4,2 <span className="text-lg text-muted-foreground font-medium">t/ha</span></p>
              <p className="text-xs text-muted-foreground">Rendement attendu par hectare</p>
            </div>
            <div className="text-right">
              <p className="text-xl font-extrabold text-green-700">₹34,000</p>
              <p className="text-xs text-muted-foreground">Bénéfice estimé</p>
            </div>
          </div>
          <div className="bg-green-50 rounded-xl p-3">
            <p className="text-[14px] text-green-800 font-semibold">Estimation pour les 2,5 acres de la parcelle Nord, compte tenu de l’état du sol et du plan de fertilisation recommandé.</p>
          </div>
        </Card>

        {/* Timeline preview */}
        <Card className="p-4">
          <p className="text-[14px] font-extrabold text-primary uppercase tracking-widest mb-3">Calendrier de culture</p>
          <div className="relative pl-5">
            <div className="absolute left-2 top-0 bottom-0 w-0.5 bg-green-100" />
            {[
              { day: "Jour 1", task: "Acheter les semences et préparer le sol" },
              { day: "Jour 3", task: "Traitement des semences" },
              { day: "Jour 15", task: "Semis" },
              { day: "Jour 35", task: "Premier apport d’engrais" },
              { day: "Jour 60", task: "Irrigation et désherbage" },
              { day: "Jour 120", task: "Récolte" },
            ].map(({ day, task }) => (
              <div key={day} className="relative flex items-start gap-3 mb-3 last:mb-0">
                <div className="absolute -left-3.5 w-3 h-3 rounded-full bg-primary border-2 border-white mt-0.5" />
                <div>
                  <span className="text-[14px] font-extrabold text-primary">{day}</span>
                  <p className="text-xs font-semibold text-foreground">{task}</p>
                </div>
              </div>
            ))}
          </div>
          <button onClick={() => onNav("planner")} className="mt-3 w-full py-2.5 rounded-xl border-2 border-primary text-primary text-sm font-bold flex items-center justify-center gap-1.5 hover:bg-secondary transition-all active:scale-95">
            <Calendar size={14} /> Voir le planning complet
          </button>
        </Card>

        <button className="w-full py-4 rounded-xl bg-primary text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg active:scale-95 transition-all">
          <Play size={18} /> Démarrer la culture du blé
        </button>
      </div>
    </div>
  );
}

// ─── Screen 9: Soil Health Correction Plan ────────────────────────────────────

function SoilHealthScreen({ onNav }: { onNav: (s: Screen) => void }) {
  const score = 78;
  const nutrients = [
    { name: "Azote", val: 187, max: 280, status: "Normal", color: "bg-green-500" },
    { name: "Phosphore", val: 42, max: 120, status: "Faible", color: "bg-red-400" },
    { name: "Potassium", val: 156, max: 200, status: "Bon", color: "bg-green-500" },
    { name: "Carbone organique", val: 0.6, max: 1.5, status: "Faible", color: "bg-amber-400" },
  ];

  return (
    <div className="min-h-screen bg-background pb-24">
      <GreenHeader title="Plan de santé du sol" subtitle="Programme de correction et d’amélioration" onBack={() => onNav("home")} />

      <div className="px-4 pt-4 flex flex-col gap-4">
        {/* Health score */}
        <Card className="p-4">
          <p className="text-[14px] font-extrabold text-primary uppercase tracking-widest mb-4">État actuel du sol</p>
          <div className="flex items-center gap-4">
            <div className="relative w-20 h-20 shrink-0">
              <svg viewBox="0 0 64 64" className="w-20 h-20 -rotate-90">
                <circle cx="32" cy="32" r="26" fill="none" stroke="#E8F5E9" strokeWidth="6" />
                <circle cx="32" cy="32" r="26" fill="none" stroke="#2E7D32" strokeWidth="6"
                  strokeDasharray={`${2 * Math.PI * 26 * score / 100} ${2 * Math.PI * 26}`} strokeLinecap="round" />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center rotate-90">
                <span className="text-xl font-extrabold text-foreground">{score}</span>
                <span className="text-[14px] text-muted-foreground">/100</span>
              </div>
            </div>
            <div>
              <p className="text-base font-extrabold text-foreground">Bon état</p>
              <p className="text-xs text-muted-foreground mt-0.5">Quelques ajustements nécessaires</p>
              <div className="flex gap-1.5 mt-2">
                <span className="text-[14px] font-bold bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full">Humidité : normale</span>
                <span className="text-[14px] font-bold bg-red-100 text-red-600 px-2 py-0.5 rounded-full">P : faible</span>
              </div>
              <p className="text-xs text-primary font-bold mt-2">Saison : rabi 2024–2025</p>
            </div>
          </div>
        </Card>

        {/* Nutrient status */}
        <Card className="p-4">
          <p className="text-[14px] font-extrabold text-primary uppercase tracking-widest mb-3">État des nutriments</p>
          <div className="flex flex-col gap-3">
            {nutrients.map(({ name, val, max, status, color }) => (
              <div key={name}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-semibold text-foreground">{name}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">{val} / {max}</span>
                    <span className={`text-[14px] font-bold px-1.5 py-0.5 rounded-full ${status === "Faible" ? "bg-red-100 text-red-600" : "bg-emerald-100 text-emerald-700"}`}>{status}</span>
                  </div>
                </div>
                <div className="h-2 bg-muted rounded-full">
                  <div className={`h-full rounded-full ${color}`} style={{ width: `${(val / max) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Correction cards */}
        {[
          { icon: <Recycle size={18} />, color: "bg-green-100 text-green-700", title: "Lombricompost", badge: "Biologique", desc: "Applique 2 t/ha pour restaurer le carbone organique et la structure du sol.", steps: ["Prépare les lits de compost 30 jours avant l’application.", "Incorpore le compost dans les 15 premiers centimètres du sol.", "Arrose légèrement après l’application."] },
          { icon: <Leaf size={18} />, color: "bg-emerald-100 text-emerald-700", title: "Apports organiques", badge: "Naturel", desc: "Incorporation d’engrais vert et de résidus de culture", steps: ["Cultive du dhaincha comme engrais vert pendant 45 jours.", "Incorpore-le au moment de la floraison.", "Laisse décomposer pendant 15 jours."] },
          { icon: <FlaskConical size={18} />, color: "bg-blue-100 text-blue-600", title: "Biostimulants", badge: "Bio", desc: "Inoculant mycorhizien pour améliorer l’absorption du phosphore", steps: ["Applique la culture de bactéries PSB à raison de 5 kg/ha.", "Mélange au compost avant l’application.", "Arrose immédiatement après l’épandage."] },
          { icon: <Droplets size={18} />, color: "bg-cyan-100 text-cyan-600", title: "Amendements naturels", badge: "Biologique", desc: "Préparation liquide de Jeevamrut pour stimuler l’activité microbienne du sol", steps: ["Mélange 10 L de bouse de vache, 10 L d’urine de vache et 2 kg de sucre de canne brut dans 200 L d’eau.", "Laisse fermenter 5 jours.", "Dilue le mélange et applique-le au goutte-à-goutte."] },
        ].map(({ icon, color, title, badge, desc, steps }) => (
          <Card key={title} className="p-4">
            <div className="flex items-center gap-3 mb-2">
              <div className={`w-9 h-9 rounded-xl ${color} flex items-center justify-center shrink-0`}>{icon}</div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-extrabold text-foreground">{title}</p>
                  <span className="text-[14px] font-bold bg-secondary text-primary px-1.5 py-0.5 rounded-full">{badge}</span>
                </div>
                <p className="text-[14px] text-muted-foreground">{desc}</p>
              </div>
            </div>
            <div className="bg-muted/50 rounded-xl p-3 flex flex-col gap-1.5">
              {steps.map((s, i) => (
                <div key={i} className="flex items-start gap-2">
                  <span className="w-4 h-4 rounded-full bg-primary text-white text-[12px] font-extrabold flex items-center justify-center shrink-0">{i + 1}</span>
                  <p className="text-[14px] text-foreground">{s}</p>
                </div>
              ))}
            </div>
          </Card>
        ))}

        {/* Home remedies */}
        <Card className="p-4">
          <p className="text-[14px] font-extrabold text-primary uppercase tracking-widest mb-3">Préparations maison</p>
          {[
            { title: "Cendre de bois", tip: "Épands 500 kg/ha pour améliorer le taux de potassium et ajuster le pH." },
            { title: "Tourteau de neem", tip: "Incorpore 250 kg/ha pour freiner les nématodes et fertiliser le sol." },
            { title: "Jus de tige de bananier", tip: "Dilue à 1:10 et arrose le sol pour apporter des oligo-éléments." },
          ].map(({ title, tip }) => (
            <div key={title} className="flex items-start gap-2 mb-2 last:mb-0">
              <div className="w-6 h-6 rounded-lg bg-amber-100 flex items-center justify-center shrink-0 mt-0.5"><Sprout size={12} className="text-amber-700" /></div>
              <div><p className="text-xs font-bold text-foreground">{title}</p><p className="text-[14px] text-muted-foreground">{tip}</p></div>
            </div>
          ))}
        </Card>

        {/* Correction timeline */}
        <Card className="p-4">
          <p className="text-[14px] font-extrabold text-primary uppercase tracking-widest mb-3">Calendrier des corrections</p>
          <div className="relative pl-5">
            <div className="absolute left-2 top-0 bottom-0 w-0.5 bg-green-100" />
            {[
              { week: "Semaine 1", task: "Appliquer le lombricompost et la culture de bactéries PSB" },
              { week: "Semaine 2", task: "Incorporer l’engrais vert" },
              { week: "Semaines 3 à 4", task: "Appliquer le Jeevamrut liquide" },
              { week: "Semaine 6", task: "Analyser de nouveau le sol pour vérifier le taux de phosphore" },
              { week: "Semaine 8", task: "Appliquer du DAP si le phosphore reste sous 60 mg/kg" },
            ].map(({ week, task }) => (
              <div key={week} className="relative flex items-start gap-3 mb-3 last:mb-0">
                <div className="absolute -left-3.5 w-3 h-3 rounded-full bg-primary border-2 border-white mt-0.5" />
                <div>
                  <span className="text-[14px] font-extrabold text-primary">{week}</span>
                  <p className="text-xs font-semibold text-foreground" dangerouslySetInnerHTML={{ __html: task }} />
                </div>
              </div>
            ))}
          </div>
        </Card>

        <button className="w-full py-4 rounded-xl bg-gradient-to-r from-green-700 to-green-500 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg active:scale-95 transition-all mb-2">
          <Volume2 size={18} /> Écouter les étapes du plan
        </button>
      </div>

      <VoiceFAB />
      <BottomNav active="home" onNav={onNav} />
    </div>
  );
}

// ─── Screen 10: Daily Activity Planner ───────────────────────────────────────

function PlannerScreen({ onNav }: { onNav: (s: Screen) => void }) {
  const [reminder, setReminder] = useState(true);
  const today = 35;

  const activities = [
    { day: 1, title: "Achat des semences", icon: <ShoppingBag size={16} />, color: "bg-blue-100 text-blue-700", done: true },
    { day: 3, title: "Traitement des semences", icon: <FlaskConical size={16} />, color: "bg-purple-100 text-purple-700", done: true },
    { day: 7, title: "Préparation du sol", icon: <Sprout size={16} />, color: "bg-green-100 text-green-700", done: true },
    { day: 15, title: "Semis", icon: <Wheat size={16} />, color: "bg-amber-100 text-amber-700", done: true },
    { day: 35, title: "Premier apport d’engrais", icon: <Package size={16} />, color: "bg-orange-100 text-orange-700", done: false, isToday: true },
    { day: 45, title: "Premier arrosage", icon: <Droplet size={16} />, color: "bg-cyan-100 text-cyan-700", done: false },
    { day: 60, title: "Désherbage et deuxième apport d’engrais", icon: <Scissors size={16} />, color: "bg-rose-100 text-rose-700", done: false },
    { day: 90, title: "Surveillance des maladies", icon: <Bug size={16} />, color: "bg-red-100 text-red-600", done: false },
    { day: 120, title: "Récolte", icon: <Award size={16} />, color: "bg-yellow-100 text-yellow-700", done: false },
  ];

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="agrismart-header px-5 pt-12 pb-6">
        <h1 className="text-white text-xl font-extrabold">Planning des activités</h1>
        <p className="text-green-200 text-xs mt-1">Culture du blé · Parcelle Nord</p>
        <div className="mt-4 flex items-center gap-3 bg-white/20 rounded-xl px-4 py-3">
          <div className="flex-1">
            <p className="text-green-200 text-[14px] font-bold uppercase">Durée</p>
            <p className="text-white font-extrabold text-sm">120 jours · Rabi 2024–2025</p>
          </div>
          <div className="text-right">
            <p className="text-green-200 text-[14px] font-bold uppercase">Aujourd’hui</p>
            <p className="text-white font-extrabold text-sm">Jour {today}</p>
          </div>
        </div>
      </div>

      {/* Progress bar */}
      <div className="px-4 pt-4">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-xs font-bold text-foreground">Progression globale</span>
          <span className="text-xs font-bold text-primary">{Math.round((today / 120) * 100)} %</span>
        </div>
        <div className="h-2.5 bg-muted rounded-full mb-1">
          <div className="h-full bg-primary rounded-full" style={{ width: `${(today / 120) * 100}%` }} />
        </div>
        <div className="flex justify-between text-[14px] text-muted-foreground">
          <span>Jour 1 · Semis</span><span>Jour 120 · Récolte</span>
        </div>
      </div>

      {/* Today's task */}
      <div className="px-4 pt-4">
        <Card className="p-4 border-primary/30 bg-green-50">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
            <p className="text-[14px] font-extrabold text-primary uppercase tracking-widest">Aujourd’hui · Jour {today}</p>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-100 flex items-center justify-center text-orange-700 shrink-0">
              <Package size={20} />
            </div>
            <div className="flex-1">
              <p className="text-base font-extrabold text-foreground">Premier apport d’engrais</p>
              <p className="text-xs text-muted-foreground mt-1">Épands uniformément 75 kg/ha de DAP, puis arrose légèrement.</p>
              <div className="flex gap-2 mt-3">
                <button className="flex-1 py-2.5 rounded-xl bg-primary text-white font-bold text-xs flex items-center justify-center gap-1 active:scale-95 transition-all">
                  <CheckCircle2 size={13} /> Marquer comme fait
                </button>
                <button className="flex-1 py-2.5 rounded-xl border border-primary text-primary font-bold text-xs flex items-center justify-center gap-1 active:scale-95 transition-all">
                  <Volume2 size={13} /> Guide audio
                </button>
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Reminder toggle */}
      <div className="px-4 pt-3">
        <Card className="p-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bell size={16} className="text-primary" />
            <span className="text-sm font-bold text-foreground">Rappels quotidiens</span>
          </div>
          <button onClick={() => setReminder(!reminder)}
            className={`w-12 h-6 rounded-full transition-all relative ${reminder ? "bg-primary" : "bg-muted"}`}>
            <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${reminder ? "left-6" : "left-0.5"}`} />
          </button>
        </Card>
      </div>

      {/* Timeline */}
      <div className="px-4 pt-4">
        <p className="text-sm font-extrabold text-foreground mb-3">Calendrier complet</p>
        <div className="relative">
          <div className="absolute left-5 top-0 bottom-0 w-0.5 bg-green-100" />
          {activities.map((a) => (
            <div key={a.day} className={`relative flex items-start gap-3 mb-3 ${a.isToday ? "opacity-100" : ""}`}>
              <div className={`absolute left-3.5 w-3 h-3 rounded-full border-2 border-white mt-3.5 ${a.done ? "bg-primary" : a.isToday ? "bg-amber-400 ring-2 ring-amber-200" : "bg-muted"}`} />
              <div className="w-10 shrink-0" />
              <Card className={`flex-1 p-3 ${a.isToday ? "border-amber-300 bg-amber-50" : a.done ? "opacity-60" : ""}`}>
                <div className="flex items-center gap-2">
                  <div className={`w-7 h-7 rounded-lg ${a.color} flex items-center justify-center shrink-0`}>{a.icon}</div>
                  <div className="flex-1">
                    <p className="text-xs font-extrabold text-foreground">{a.title}</p>
                    <p className={`text-[14px] font-bold ${a.isToday ? "text-amber-600" : a.done ? "text-green-600" : "text-muted-foreground"}`}>
                      Jour {a.day} {a.isToday ? "· Aujourd’hui" : a.done ? "· Terminé" : ""}
                    </p>
                  </div>
                  {a.done && <CheckCircle2 size={16} className="text-green-600 shrink-0" />}
                  {a.isToday && <span className="text-[14px] font-bold bg-amber-200 text-amber-800 px-2 py-0.5 rounded-full">Aujourd’hui</span>}
                </div>
              </Card>
            </div>
          ))}
        </div>
      </div>

      <VoiceFAB />
      <BottomNav active="planner" onNav={onNav} />
    </div>
  );
}

// ─── Screen 11: Crop Value Addition ──────────────────────────────────────────

function ValueAdditionScreen({ onNav }: { onNav: (s: Screen) => void }) {
  const [crop, setCrop] = useState("Blé");

  const options = [
    {
      name: "Production de farine de blé",
      cost: "₹25,000",
      profit: "₹60,000",
      location: "Moulin du district de Nalgonda",
      icon: <Package size={20} />,
      color: "bg-amber-100 text-amber-700",
      steps: ["Nettoyer et sécher le blé (humidité inférieure à 12 %)", "Trier les grains au tamis en isolant les plus gros", "Faire moudre le blé dans un moulin certifié et conditionner sous sa marque", "Vendre directement aux boulangeries locales ou en ligne"],
    },
    {
      name: "Aliment pour animaux au son de blé",
      cost: "₹8,000",
      profit: "₹22,000",
      location: "Coopérative locale d’alimentation animale",
      icon: <TreePine size={20} />,
      color: "bg-green-100 text-green-700",
      steps: ["Récupérer le son issu de la mouture", "Mélanger avec des compléments minéraux", "Conditionner en sacs de 25 kg", "Distribuer auprès des éleveurs laitiers"],
    },
    {
      name: "Vente de blé complet biologique",
      cost: "₹12,000",
      profit: "₹48,000",
      location: "En ligne / marchés de producteurs",
      icon: <Star size={20} />,
      color: "bg-purple-100 text-purple-700",
      steps: ["Faire certifier l’exploitation biologique selon la norme NPOP", "Conditionner en sacs de marque de 1 ou 5 kg", "Proposer les produits sur AgroStar, FarMart et les groupes WhatsApp", "Obtenir 35 à 40 ₹/kg de plus que le prix de soutien"],
    },
  ];

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="agrismart-header px-5 pt-12 pb-6">
        <h1 className="text-white text-xl font-extrabold">Valorisation des récoltes</h1>
        <p className="text-green-200 text-xs mt-1">Tire davantage de revenus de ta récolte</p>
      </div>

      <div className="px-4 pt-4 flex flex-col gap-4">
        <Card className="p-4">
          <SelectField label="Culture récoltée" value={crop} onChange={setCrop} options={["Blé", "Riz", "Maïs", "Soja", "Coton", "Tomate"]} />
        </Card>

        <div className="flex items-center gap-2 px-1">
          <div className="w-1 h-5 rounded-full bg-accent" />
          <p className="text-sm font-extrabold text-foreground">Trois pistes de valorisation</p>
        </div>

        {options.map((opt, idx) => (
          <Card key={opt.name} className="p-4">
            <div className="flex items-start gap-3 mb-3">
              <div className={`w-12 h-12 rounded-2xl ${opt.color} flex items-center justify-center shrink-0`}>{opt.icon}</div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-extrabold text-foreground">{opt.name}</p>
                  {idx === 0 && <span className="text-[14px] font-bold bg-primary text-white px-1.5 py-0.5 rounded-full">#1</span>}
                </div>
                <div className="flex items-center gap-1.5 mt-1">
                  <MapPin size={11} className="text-muted-foreground" />
                  <p className="text-[14px] text-muted-foreground">{opt.location}</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 mb-3">
              <div className="bg-red-50 rounded-xl p-2.5">
                <p className="text-[14px] text-muted-foreground font-bold uppercase mb-0.5">Coût estimé</p>
                <p className="text-base font-extrabold text-red-600">{opt.cost}</p>
              </div>
              <div className="bg-green-50 rounded-xl p-2.5">
                <p className="text-[14px] text-muted-foreground font-bold uppercase mb-0.5">Bénéfice estimé</p>
                <p className="text-base font-extrabold text-green-700">{opt.profit}</p>
              </div>
            </div>

            <div className="bg-muted/40 rounded-xl p-3 mb-3">
              <p className="text-[14px] font-extrabold text-primary uppercase tracking-widest mb-2">Étapes à suivre</p>
              {opt.steps.map((s, i) => (
                <div key={i} className="flex items-start gap-2 mb-1.5 last:mb-0">
                  <span className="w-4 h-4 rounded-full bg-primary text-white text-[12px] font-extrabold flex items-center justify-center shrink-0">{i + 1}</span>
                  <p className="text-[14px] text-foreground">{s}</p>
                </div>
              ))}
            </div>

            <button className="w-full py-3 rounded-xl border-2 border-primary text-primary font-bold text-sm flex items-center justify-center gap-2 hover:bg-secondary transition-all active:scale-95">
              <BookOpen size={15} /> En savoir plus
            </button>
          </Card>
        ))}
      </div>

      <VoiceFAB />
      <BottomNav active="home" onNav={onNav} />
    </div>
  );
}

// ─── Screen 12: Profile ───────────────────────────────────────────────────────

function ProfileScreen({ onNav }: { onNav: (s: Screen) => void }) {
  const { plots, field, setField, fieldNames } = useContext(FieldContext);
  const [editing, setEditing] = useState(false);
  const [notifs, setNotifs] = useState(true);
  const [settings, setSettings] = useState<AppSettings>(loadSettings);
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsError, setSettingsError] = useState(false);

  async function changeVoiceLanguage(voiceLanguage: string) {
    const updated = { ...settings, voiceLanguage };
    setSavingSettings(true);
    setSettingsError(false);
    try {
      await storeSettings(updated);
      setSettings(updated);
    } catch {
      setSettingsError(true);
    } finally {
      setSavingSettings(false);
    }
  }
  const [form, setForm] = useState({ farmName: "Ferme de la Vallée verte", fieldName: "Parcelle Nord", area: "2.5", soilType: "Limoneux", crop: "Maïs" });
  const set = (k: keyof typeof form) => (v: string) => setForm((p) => ({ ...p, [k]: v }));

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header */}
      <div className="agrismart-header px-5 pt-12 pb-10">
        <div className="flex flex-col items-center gap-3">
          <div className="relative">
            <div className="w-20 h-20 rounded-full bg-white/20 border-4 border-white/40 flex items-center justify-center">
              <span className="text-white text-3xl font-extrabold">NR</span>
            </div>
            <button className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-accent flex items-center justify-center shadow-md">
              <Camera size={13} className="text-amber-900" />
            </button>
          </div>
          <div className="text-center">
            <h1 className="text-white text-xl font-extrabold">Nignan Abdoul Rafic</h1>
            <p className="text-green-200 text-sm font-medium">+226 06 12 34 56</p>
            <p className="text-green-200 text-xs">rafficagrismart</p>
          </div>
          <div className="flex gap-3">
            {[[String(fieldNames.length), "Parcelles"], ["7,5", "acres"], ["78", "Score"]].map(([val, label]) => (
              <div key={label} className="bg-white/20 rounded-xl px-4 py-2 text-center">
                <p className="text-white text-lg font-extrabold">{val}</p>
                <p className="text-green-200 text-[14px] font-medium">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="px-4 -mt-4 flex flex-col gap-4">
        {/* Personal info */}
        <Card className="p-4">
          <p className="text-[14px] font-extrabold text-primary uppercase tracking-widest mb-3">Informations personnelles</p>
          {[["Nom complet", "Nignan Abdoul Rafic"], ["Mobile", "+226 06 12 34 56"], ["E-mail", "rafficagrismart"]].map(([l, v]) => (
            <div key={l} className="flex items-center justify-between py-2.5 border-b border-border last:border-0">
              <span className="text-xs text-muted-foreground font-semibold">{l}</span>
              <span className="text-xs font-bold text-foreground">{v}</span>
            </div>
          ))}
        </Card>

        {/* Farm details */}
        <Card className="p-4">
          <div className="flex items-center justify-between mb-3">
            <p className="text-[14px] font-extrabold text-primary uppercase tracking-widest">Informations sur l’exploitation</p>
            <button onClick={() => setEditing(!editing)} className="flex items-center gap-1 text-xs font-bold text-primary">
              <Edit3 size={13} /> {editing ? "Terminer" : "Modifier"}
            </button>
          </div>
          {editing ? (
            <div className="flex flex-col gap-3">
              <InputField label="Nom de l’exploitation" value={form.farmName} onChange={set("farmName")} />
              <InputField label="Nom de la parcelle" value={form.fieldName} onChange={set("fieldName")} />
              <InputField label="Superficie (acres)" type="number" value={form.area} onChange={set("area")} />
              <SelectField label="Type de sol" value={form.soilType} onChange={set("soilType")} options={["Limoneux","Sableux","Argileux","À dominante limoneuse","Sol noir argileux","Latérite rouge"]} />
              <SelectField label="Culture préférée" value={form.crop} onChange={set("crop")} options={supportedCrops} />
              <PrimaryButton onClick={() => setEditing(false)}>Enregistrer les modifications</PrimaryButton>
            </div>
          ) : (
            <>
              {[["Nom de l’exploitation", form.farmName], ["Nom de la parcelle", form.fieldName], ["Superficie", `${form.area.replace(".", ",")} acres`], ["Type de sol", form.soilType], ["Culture préférée", form.crop]].map(([l, v]) => (
                <div key={l} className="flex items-center justify-between py-2.5 border-b border-border last:border-0">
                  <span className="text-xs text-muted-foreground font-semibold">{l}</span>
                  <span className="text-xs font-bold text-foreground">{v}</span>
                </div>
              ))}
            </>
          )}
        </Card>

        {plots.length > 0 && (
          <Card className="p-4">
            <h2 className="text-base font-extrabold mb-2">Parcelles ajoutées</h2>
            {plots.map((plot) => (
              <button key={plot.name} type="button" aria-pressed={field === plot.name} onClick={() => { setField(plot.name); onNav("home"); }}
                className="w-full min-h-12 flex items-center gap-3 text-left py-2.5 border-b border-border last:border-0">
                <MapPin size={18} className="text-primary shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold break-words">{plot.name}</span>
                  <span className="block text-xs text-muted-foreground">{[plot.crop, plot.area !== null && formatPlotArea(plot.area), plot.soil].filter(Boolean).join(" · ")}</span>
                </span>
                <ChevronRight size={16} className="text-muted-foreground shrink-0" />
              </button>
            ))}
          </Card>
        )}

        {/* Device info */}
        <Card className="p-4">
          <p className="text-[14px] font-extrabold text-primary uppercase tracking-widest mb-3">Informations sur le capteur</p>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-secondary flex items-center justify-center"><BluetoothConnected size={20} className="text-primary" /></div>
            <div className="flex-1">
              <p className="text-sm font-extrabold text-foreground font-mono">AGS-2024-BT-7742</p>
              <p className="text-xs text-muted-foreground mt-0.5">Micrologiciel v2.1.4 · Batterie à 78 %</p>
            </div>
            <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700">Actif</span>
          </div>
        </Card>

        {/* Settings */}
        <Card className="p-4">
          <p className="text-[14px] font-extrabold text-primary uppercase tracking-widest mb-2">Réglages</p>
          <div className="flex items-center justify-between py-3 border-b border-border">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-secondary flex items-center justify-center"><Bell size={15} className="text-primary" /></div>
              <span className="text-sm font-semibold text-foreground">Notifications</span>
            </div>
            <button onClick={() => setNotifs(!notifs)} className={`w-12 h-6 rounded-full transition-all relative ${notifs ? "bg-primary" : "bg-muted"}`}>
              <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${notifs ? "left-6" : "left-0.5"}`} />
            </button>
          </div>
          <label className="w-full flex items-center gap-3 py-3 border-b border-border">
            <div className="w-8 h-8 rounded-lg bg-secondary flex items-center justify-center text-primary"><Globe size={15} /></div>
            <span className="flex-1 text-left text-sm font-semibold text-foreground">Langue de la voix</span>
            <select value={settings.voiceLanguage} onChange={(e) => changeVoiceLanguage(e.target.value)} disabled={savingSettings}
              className="text-xs font-semibold text-foreground bg-secondary rounded-lg px-2 py-1.5 focus:outline-none">
              {voiceLanguages.map((language) => (
                <option key={language.id} value={language.id} disabled={!language.available}>
                  {language.available ? language.label : `${language.label} (bientôt)`}
                </option>
              ))}
            </select>
          </label>
          {settingsError && <p role="alert" className="text-xs text-destructive py-1">Impossible d’enregistrer la langue. Réessaie.</p>}
          {[
            [<BookOpen size={15} />, "À propos d’AgriSmart", ""],
            [<Shield size={15} />, "Politique de confidentialité", ""],
          ].map(([icon, label, value], i) => (
            <button key={i} className="w-full flex items-center gap-3 py-3 border-b border-border last:border-0 hover:bg-muted/30 transition-colors">
              <div className="w-8 h-8 rounded-lg bg-secondary flex items-center justify-center text-primary">{icon}</div>
              <span className="flex-1 text-left text-sm font-semibold text-foreground">{label}</span>
              {value && <span className="text-xs text-muted-foreground">{value}</span>}
              <ChevronRight size={15} className="text-muted-foreground" />
            </button>
          ))}
        </Card>

        <button onClick={() => onNav("login")}
          className="w-full py-4 rounded-xl border-2 border-red-200 bg-red-50 text-red-600 font-bold text-sm flex items-center justify-center gap-2 hover:bg-red-100 transition-all active:scale-95">
          <LogOut size={18} /> Se déconnecter
        </button>
        <p className="text-center text-xs text-muted-foreground pb-2">AgriSmart · Pour les agriculteurs 🌾</p>
      </div>

      <BottomNav active="profile" onNav={onNav} />
    </div>
  );
}

// ─── Recommendations Hub ──────────────────────────────────────────────────────

function RecommendationsHub({ onNav }: { onNav: (s: Screen) => void }) {
  const options = [
    { title: "Conseils de fertilisation", desc: "Consulte le plan d’apport en engrais pour la parcelle.", icon: <FlaskConical size={25} />, color: "bg-amber-100 text-amber-800", screen: "fertilizer-rec" as const },
    { title: "Analyser une plante", desc: "Prends une photo ou importe une image pour examiner ta plante.", icon: <Camera size={25} />, color: "bg-secondary text-primary", screen: "plant-analysis" as const },
  ];
  return (
    <div className="min-h-screen bg-background pb-24">
      <GreenHeader title="Conseils" />
      <div className="px-4 pt-5 flex flex-col gap-4">
        {options.map(({ title, desc, icon, color, screen }) => (
          <button key={screen} type="button" onClick={() => onNav(screen)} aria-label={title}
            className="w-full text-left bg-white rounded-2xl shadow-sm border border-border p-4 flex items-start gap-3 hover:border-primary/30 transition-colors">
            <div className={`w-12 h-12 rounded-xl ${color} flex items-center justify-center shrink-0`} aria-hidden="true">{icon}</div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-extrabold text-foreground">{title}</p>
              <p className="text-xs text-muted-foreground mt-1">{desc}</p>
            </div>
            <ChevronRight size={18} className="text-muted-foreground mt-1 shrink-0" aria-hidden="true" />
          </button>
        ))}
      </div>
      <BottomNav active="recommendations" onNav={onNav} />
    </div>
  );
}

async function analyzePlant(payload: PlantRequest): Promise<PlantReport> {
  if (hasHost()) return requestHost("analyze-plant", payload, 95000);
  const url = (import.meta.env.VITE_SERVER_URL || "http://localhost:3000").replace(/\/+$/, "");
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 85000);
  try {
    const response = await fetch(`${url}/api/inspection`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...payload, mode: "photo" }),
      signal: controller.signal,
    });
    if (!response.ok) throw new Error("Analyse indisponible");
    return await response.json();
  } finally {
    window.clearTimeout(timeout);
  }
}

function PlantAnalysisScreen({ onNav }: { onNav: (s: Screen) => void }) {
  const { plots, field } = useContext(FieldContext);
  const plot = plots.find((entry) => entry.name === field);
  const cameraInput = useRef<HTMLInputElement>(null);
  const galleryInput = useRef<HTMLInputElement>(null);
  const resultSection = useRef<HTMLElement>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const [report, setReport] = useState<PlantReport | null>(null);
  const [loadingPhoto, setLoadingPhoto] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const busy = loadingPhoto || analyzing;

  useEffect(() => {
    if (!report) return;
    resultSection.current?.scrollIntoView({ block: "start", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [report]);

  function replacePhoto(data: string) {
    setPhoto(data);
    setReport(null);
    setError(null);
  }

  async function choose(source: PhotoSource) {
    if (busy) return;
    if (!nativeBridge()) {
      (source === "camera" ? cameraInput : galleryInput).current?.click();
      return;
    }
    setLoadingPhoto(true);
    setError(null);
    try {
      const image = await requestHost("pick-photo", source, 120000);
      if (image) replacePhoto(image);
    } catch {
      setError("Impossible d’ouvrir la caméra ou la galerie. Vérifie les autorisations et réessaie.");
    } finally {
      setLoadingPhoto(false);
    }
  }

  async function importPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setLoadingPhoto(true);
    setError(null);
    try {
      replacePhoto(await photoJpeg(file));
    } catch {
      setError("Impossible de lire cette image. Essaie avec une photo JPEG ou PNG.");
    } finally {
      setLoadingPhoto(false);
    }
  }

  async function analyse() {
    if (!photo || busy) return;
    setAnalyzing(true);
    setReport(null);
    setError(null);
    try {
      const result = await analyzePlant({ imageBase64: photo, cropType: plot?.crop, soil: plot?.soil || undefined });
      if (!result || (!result.sante && !result.observation && !result.anomalie)) throw new Error("Réponse vide");
      setReport(result);
    } catch {
      setError("L’analyse a échoué. Vérifie que le serveur AgriSmart est accessible, puis réessaie.");
    } finally {
      setAnalyzing(false);
    }
  }

  return (
    <div className="min-h-screen bg-background pb-24">
      <GreenHeader title="Analyser une plante" onBack={() => onNav("advice")} />
      <div className="px-4 pt-5 flex flex-col gap-4">
        <Card className="p-4 flex flex-col gap-3">
          <h2 className="text-lg font-extrabold">Photo de la plante</h2>
          {photo ? (
            <img src={`data:image/jpeg;base64,${photo}`} alt="Photo de la plante sélectionnée" className="w-full max-h-64 object-contain rounded-xl bg-muted" />
          ) : (
            <p className="text-sm text-muted-foreground">Photographie la plante à la lumière du jour. Si tu observes un problème, montre aussi la partie touchée.</p>
          )}
          <input ref={cameraInput} type="file" accept="image/*" capture="environment" className="hidden" onChange={importPhoto} />
          <input ref={galleryInput} type="file" accept="image/*" className="hidden" onChange={importPhoto} />
          <PrimaryButton variant="outline" disabled={busy} onClick={() => choose("camera")}><Camera size={19} /> Prendre une photo</PrimaryButton>
          <PrimaryButton variant="outline" disabled={busy} onClick={() => choose("library")}><ImageIcon size={19} /> Importer une photo</PrimaryButton>
        </Card>
        {loadingPhoto && <p role="status" className="text-xs text-muted-foreground">Préparation de la photo…</p>}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {photo && <PrimaryButton disabled={busy} onClick={analyse}>{analyzing ? "Analyse en cours…" : "Analyser la photo"}</PrimaryButton>}
        {report && (
          <section ref={resultSection} aria-live="polite" className="scroll-mt-4">
            <Card className="p-4 flex flex-col gap-3">
              <h2 className="text-lg font-extrabold">Résultat de l’analyse</h2>
              {report.sante && <p className="text-sm"><strong>État de la plante</strong> · {report.sante}</p>}
              {report.stade_detecte && <p className="text-sm"><strong>Stade observé</strong> · {report.stade_detecte}</p>}
              {report.observation && <p className="text-sm text-muted-foreground">{report.observation}</p>}
              {report.anomalie?.presente && (
                <div className="bg-amber-50 rounded-xl p-3">
                  <p className="text-sm font-bold text-amber-900">{report.anomalie.type || "Anomalie possible"}</p>
                  {report.anomalie.description && <p className="text-xs text-amber-900 mt-1">{report.anomalie.description}</p>}
                </div>
              )}
              {Array.isArray(report.recommandations) && report.recommandations.length > 0 && (
                <div>
                  <h3 className="text-sm font-bold mb-1">Que faire ?</h3>
                  <ul className="list-disc pl-5 space-y-1 text-xs text-muted-foreground">
                    {report.recommandations.map((tip, index) => <li key={index}>{tip}</li>)}
                  </ul>
                </div>
              )}
            </Card>
          </section>
        )}
      </div>
      <BottomNav active="recommendations" onNav={onNav} />
    </div>
  );
}

// ─── Root App ─────────────────────────────────────────────────────────────────

export default function App() {
  const [screen, setScreen] = useState<Screen>("login");
  const [plots, setPlots] = useState<Plot[]>(loadPlots);
  const [field, setField] = useState(() => plots.at(-1)?.name ?? sampleFieldNames[0]);
  const previousScreen = useRef<Screen>("home");
  const fieldNames = [...sampleFieldNames, ...plots.map((plot) => plot.name)];
  const fieldCrop = plots.find((plot) => plot.name === field)?.crop ?? sampleFieldCrops[field] ?? null;

  function nav(s: Screen) {
    if (s === "add-field") previousScreen.current = screen;
    setScreen(s);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  async function addPlot(plot: Plot) {
    const updated = [...plots, plot];
    await storePlots(updated);
    setPlots(updated);
    setField(plot.name);
    nav("home");
  }

  return (
    <DeviceProvider>
      <FieldStatusProvider field={field} crop={fieldCrop}>
      <FieldContext.Provider value={{ plots, fieldNames, field, setField }}>
        <div className="min-h-screen bg-gray-200 flex items-start justify-center py-0"
          style={{
            fontFamily: "'DM Sans', 'Nunito', sans-serif",
            "--agrismart-header-top": headerColors.top,
            "--agrismart-header-bottom": headerColors.bottom,
          } as CSSProperties}>
          {/* Device chrome */}
          <div className="relative w-full sm:max-w-sm min-h-screen bg-background overflow-x-hidden shadow-2xl">
            {screen === "login" && <LoginScreen onNav={nav} />}
            {screen === "signup-phone" && <SignupPhoneScreen onNav={nav} />}
            {screen === "signup-otp" && <SignupOTPScreen onNav={nav} />}
            {screen === "signup-form" && <FarmerRegScreen onNav={nav} />}
            {screen === "home" && <HomeScreen onNav={nav} />}
            {screen === "advice" && <RecommendationsHub onNav={nav} />}
            {screen === "plant-analysis" && <PlantAnalysisScreen onNav={nav} />}
            {screen === "fertilizer-rec" && <FertilizerRecScreen onNav={nav} />}
            {screen === "crop-rec" && <CropRecScreen onNav={nav} />}
            {screen === "crop-details" && <CropDetailsScreen onNav={nav} />}
            {screen === "soil-health" && <SoilHealthScreen onNav={nav} />}
            {screen === "planner" && <PlannerScreen onNav={nav} />}
            {screen === "value-addition" && <ValueAdditionScreen onNav={nav} />}
            {screen === "profile" && <ProfileScreen onNav={nav} />}
            {screen === "add-field" && <FieldWizard onClose={() => nav(previousScreen.current)} onSave={addPlot} />}
          </div>
        </div>
      </FieldContext.Provider>
      </FieldStatusProvider>
    </DeviceProvider>
  );
}
