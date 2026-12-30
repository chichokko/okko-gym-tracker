import React, { useState, useRef, useEffect } from 'react';
import { User, AppConfig } from '../../../types';
import { Card, Input, Button, toast, Select } from '../../ui';
import { updateUserConfig } from '../../../services/dataService';
import { uploadImage } from '../../../services/storageService';
import { Save, Settings2, Loader2, Weight, Upload, Trash2, Image as ImageIcon, Palette, Check } from 'lucide-react';
import {
  ACCENT_PRESETS,
  DEFAULT_ACCENT_PRESET,
  isValidHex,
  getContrastingForeground,
  applyAccentTheme,
  persistAccentConfig,
  getSavedAccentConfig,
} from '../../../utils/theme';

interface AppConfigurationProps {
  user: User;
  onConfigUpdate: () => void;
}

const isDarkNow = () => typeof document !== 'undefined' && document.documentElement.classList.contains('dark');

const AppConfiguration: React.FC<AppConfigurationProps> = ({ user, onConfigUpdate }) => {
  const defaultConfig: AppConfig = { unit: 'kg', smallBrickWeight: 5, largeBrickWeight: 7.5 };
  const currentConfig = user.config || defaultConfig;

  const savedInitial = {
    accentPreset: currentConfig.accentPreset || getSavedAccentConfig().accentPreset || DEFAULT_ACCENT_PRESET,
    accentHex: currentConfig.accentHex || getSavedAccentConfig().accentHex,
  };

  const [unit, setUnit] = useState<'kg' | 'lbs'>(currentConfig.unit);
  const [smallBrick, setSmallBrick] = useState(currentConfig.smallBrickWeight.toString());
  const [largeBrick, setLargeBrick] = useState(currentConfig.largeBrickWeight.toString());
  const [logoUrl, setLogoUrl] = useState(currentConfig.logoUrl || '');
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState(currentConfig.logoUrl || '');
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Coach Accent Palette state
  const [accentPreset, setAccentPreset] = useState<string>(savedInitial.accentPreset);
  const [customHex, setCustomHex] = useState<string>(
    savedInitial.accentHex && isValidHex(savedInitial.accentHex) ? savedInitial.accentHex : '#155EFB'
  );
  const [useCustomHex, setUseCustomHex] = useState<boolean>(
    savedInitial.accentPreset === 'custom' && Boolean(savedInitial.accentHex && isValidHex(savedInitial.accentHex))
  );
  const didSaveRef = useRef(false);

  // Live preview whenever accent changes
  useEffect(() => {
    const previewConfig = useCustomHex && isValidHex(customHex)
      ? { accentPreset: 'custom', accentHex: customHex }
      : { accentPreset, accentHex: undefined };
    applyAccentTheme(previewConfig, isDarkNow());
  }, [accentPreset, customHex, useCustomHex]);

  // Revert preview on unmount if user left without saving
  useEffect(() => {
    return () => {
      if (!didSaveRef.current) {
        applyAccentTheme(savedInitial, isDarkNow());
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelectPreset = (presetId: string) => {
    setUseCustomHex(false);
    setAccentPreset(presetId);
  };

  const handleCustomHexChange = (val: string) => {
    const normalized = val.startsWith('#') ? val : `#${val}`;
    setCustomHex(normalized);
    setUseCustomHex(true);
    setAccentPreset('custom');
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (useCustomHex && !isValidHex(customHex)) {
      toast.error('Ingresa un código HEX válido (ej. #155EFB)');
      return;
    }

    setIsSaving(true);

    const accentToSave = useCustomHex
      ? { accentPreset: 'custom', accentHex: customHex }
      : { accentPreset, accentHex: undefined };

    const newConfig: AppConfig = {
      ...(user.config || defaultConfig),
      unit,
      smallBrickWeight: parseFloat(smallBrick) || defaultConfig.smallBrickWeight,
      largeBrickWeight: parseFloat(largeBrick) || defaultConfig.largeBrickWeight,
      accentPreset: accentToSave.accentPreset,
      accentHex: accentToSave.accentHex,
    };

    if (logoFile) {
      setIsUploadingLogo(true);
      const url = await uploadImage('Logos', logoFile);
      setIsUploadingLogo(false);
      if (url) {
        newConfig.logoUrl = url;
        setLogoUrl(url);
        setLogoPreview(url);
        setLogoFile(null);
      } else {
        toast.error('Error al subir el logo');
        setIsSaving(false);
        return;
      }
    } else {
      newConfig.logoUrl = logoUrl || undefined;
    }

    const success = await updateUserConfig(user.id, newConfig);
    if (success) {
      didSaveRef.current = true;
      persistAccentConfig(accentToSave);
      applyAccentTheme(accentToSave, isDarkNow());
      window.dispatchEvent(new CustomEvent('okko-accent-updated', { detail: accentToSave }));
      toast.success('Configuración guardada correctamente');
      onConfigUpdate();
    } else {
      toast.error('Error al guardar la configuración');
    }
    setIsSaving(false);
  };

  const handleLogoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Solo se permiten imágenes');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('La imagen no debe superar los 5MB');
      return;
    }

    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
    if (logoInputRef.current) logoInputRef.current.value = '';
  };

  const handleRemoveLogo = () => {
    setLogoFile(null);
    setLogoPreview('');
    setLogoUrl('');
  };

  return (
    <form onSubmit={handleSaveConfig} className="space-y-6">
      {/* Accent Palette Card */}
      <Card className="p-5 sm:p-6 space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[var(--accent-soft)] border border-[var(--accent-border)] text-[var(--accent)] flex items-center justify-center shrink-0">
            <Palette size={20} strokeWidth={1.9} />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)] tracking-tight">
              Color de acento
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Personaliza la paleta activa de tu gimnasio. Tus alumnos vinculados la heredan automáticamente.
            </p>
          </div>
        </div>

        {/* Presets Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {ACCENT_PRESETS.map(preset => {
            const selected = !useCustomHex && accentPreset === preset.id;
            const swatchHex = isDarkNow() ? preset.dark : preset.light;
            const swatchFg = getContrastingForeground(swatchHex);
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSelectPreset(preset.id)}
                className={`p-3 rounded-xl border text-left flex items-center gap-3 transition-colors cursor-pointer ${
                  selected
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                    : 'border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)]'
                }`}
              >
                <span
                  className="w-7 h-7 rounded-lg shrink-0 flex items-center justify-center border border-black/10"
                  style={{ backgroundColor: swatchHex }}
                >
                  {selected && <Check size={14} strokeWidth={2.75} style={{ color: swatchFg }} />}
                </span>
                <span className="min-w-0">
                  <span className="block text-xs font-semibold text-[var(--text-primary)] truncate">
                    {preset.name}
                  </span>
                  <span className="block text-[11px] font-mono text-[var(--text-muted)] uppercase">
                    {swatchHex}
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        {/* Custom Hex */}
        <div className="flex flex-col sm:flex-row sm:items-end gap-3 pt-2 border-t border-[var(--border)]">
          <div className="flex items-center gap-2.5">
            <input
              type="color"
              aria-label="Selector de color personalizado"
              value={isValidHex(customHex) ? customHex : '#155EFB'}
              onChange={(e) => handleCustomHexChange(e.target.value)}
              className="w-11 h-11 rounded-xl border border-[var(--border)] bg-[var(--surface)] cursor-pointer p-1 shrink-0"
            />
            <div className="w-40">
              <Input
                label="Hex personalizado"
                value={customHex}
                onChange={(e) => handleCustomHexChange(e.target.value)}
                placeholder="#155EFB"
              />
            </div>
          </div>

          {/* Live mini preview strip */}
          <div className="sm:ml-auto flex items-center gap-2.5 p-2.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)]">
            <span className="px-3 py-1.5 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-semibold whitespace-nowrap">
              Botón
            </span>
            <span className="px-3 py-1.5 rounded-lg bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-semibold whitespace-nowrap">
              Activo
            </span>
            <span className="font-mono text-xs font-bold text-[var(--accent)] px-1.5 tabular-nums">
              100 kg
            </span>
          </div>
        </div>
      </Card>

      {/* General Preferences Card */}
      <Card className="p-5 sm:p-6 space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)] text-[var(--text-primary)] flex items-center justify-center shrink-0">
            <Settings2 size={20} strokeWidth={1.9} />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)] tracking-tight">
              Preferencias generales
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Ajusta unidades de medida, poleas y logo de reportes.
            </p>
          </div>
        </div>

        <div className="space-y-5">
          <Select
            label="Unidad de medida"
            value={unit}
            onChange={(e) => setUnit(e.target.value as 'kg' | 'lbs')}
          >
            <option value="kg">Kilogramos (kg)</option>
            <option value="lbs">Libras (lbs)</option>
          </Select>

          <div className="p-4 bg-[var(--surface-subtle)] border border-[var(--border)] rounded-xl space-y-4">
            <h3 className="font-semibold text-sm text-[var(--text-primary)] flex items-center gap-2">
              <Weight size={16} className="text-[var(--text-muted)]" />
              Máquinas de polea (ladrillos)
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Define el peso base de los ladrillos para facilitar el registro en máquinas.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label={`Ladrillo pequeño (${unit})`}
                type="number"
                step="0.1"
                min="0"
                value={smallBrick}
                onChange={(e) => setSmallBrick(e.target.value)}
                required
              />
              <Input
                label={`Ladrillo grande (${unit})`}
                type="number"
                step="0.1"
                min="0"
                value={largeBrick}
                onChange={(e) => setLargeBrick(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="p-4 bg-[var(--surface-subtle)] border border-[var(--border)] rounded-xl space-y-4">
            <h3 className="font-semibold text-sm text-[var(--text-primary)] flex items-center gap-2">
              <ImageIcon size={16} className="text-[var(--text-muted)]" />
              Logo del gimnasio
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Este logo aparecerá en los PDFs y reportes generados.
            </p>
            <div className="flex items-start gap-4">
              {logoPreview ? (
                <div className="relative w-20 h-20 rounded-xl overflow-hidden border border-[var(--border)] shrink-0 bg-white">
                  <img src={logoPreview} alt="Logo" className="w-full h-full object-contain p-1" />
                </div>
              ) : (
                <div className="w-20 h-20 rounded-xl bg-[var(--surface)] flex items-center justify-center shrink-0 border border-dashed border-[var(--border-strong)]">
                  <ImageIcon size={22} className="text-[var(--text-muted)]" />
                </div>
              )}
              <div className="flex flex-col gap-2">
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleLogoSelect}
                />
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => logoInputRef.current?.click()}
                  disabled={isUploadingLogo}
                >
                  {isUploadingLogo ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
                  {logoPreview ? 'Cambiar logo' : 'Seleccionar logo'}
                </Button>
                {logoPreview && (
                  <Button type="button" variant="ghost" size="sm" onClick={handleRemoveLogo}>
                    <Trash2 size={15} />
                    Eliminar logo
                  </Button>
                )}
                {logoFile && (
                  <p className="text-xs text-[var(--text-muted)] truncate max-w-48">{logoFile.name}</p>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-4 border-t border-[var(--border)]">
          <Button type="submit" disabled={isSaving}>
            {isSaving ? <Loader2 size={17} className="animate-spin" /> : <Save size={17} />}
            Guardar configuración
          </Button>
        </div>
      </Card>
    </form>
  );
};

export default AppConfiguration;
