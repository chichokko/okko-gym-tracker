import React, { useMemo, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { Modal, SearchInput } from '../../ui';

export interface PersonPickerOption {
  id: string;
  label: string;
  subtitle?: string;
  badge?: string;
  icon?: React.ReactNode;
  isHighlighted?: boolean;
  searchText?: string;
}

interface PersonPickerProps {
  options: PersonPickerOption[];
  value: string;
  onChange: (id: string) => void;
  label?: string;
  title?: string;
  placeholder?: string;
  emptyMessage?: string;
  className?: string;
  ariaLabel?: string;
  disabled?: boolean;
}

export const PersonPicker: React.FC<PersonPickerProps> = ({
  options,
  value,
  onChange,
  label,
  title = 'Seleccionar persona',
  placeholder = 'Buscar por nombre o correo...',
  emptyMessage = 'No se encontraron personas.',
  className = '',
  ariaLabel = 'Seleccionar persona',
  disabled = false
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const selected = useMemo(
    () => options.find((opt) => opt.id === value) ?? options[0],
    [options, value]
  );

  const filteredOptions = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return options;
    return options.filter((opt) => {
      const haystack = `${opt.label} ${opt.subtitle || ''} ${opt.searchText || ''}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [options, searchTerm]);

  const handleOpen = () => {
    if (disabled) return;
    setSearchTerm('');
    setIsOpen(true);
  };

  const renderBadge = (option: PersonPickerOption, size: 'sm' | 'md') => {
    const sizeClass = size === 'sm' ? 'w-7 h-7 text-[11px]' : 'w-8 h-8 text-xs';
    const colorClass = option.isHighlighted
      ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
      : 'bg-[var(--surface)] border border-[var(--border)] text-[var(--text-primary)]';

    return (
      <span className={`${sizeClass} rounded-lg flex items-center justify-center font-bold shrink-0 ${colorClass}`}>
        {option.icon ? option.icon : option.badge}
      </span>
    );
  };

  const triggerButton = (
    <button
      type="button"
      onClick={handleOpen}
      disabled={disabled}
      className={`w-full h-11 px-3 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)] hover:border-[var(--accent)] disabled:opacity-60 disabled:pointer-events-none transition-colors flex items-center gap-2.5 text-left cursor-pointer min-w-0 ${label ? '' : className}`}
      aria-label={ariaLabel}
    >
      {selected && renderBadge(selected, 'sm')}
      <span className="text-sm font-semibold text-[var(--text-primary)] truncate flex-1">
        {selected ? selected.label : 'Seleccionar'}
      </span>
      <ChevronDown size={16} className="text-[var(--text-muted)] shrink-0" />
    </button>
  );

  return (
    <>
      {label ? (
        <div className={`flex flex-col gap-1.5 w-full min-w-0 ${className}`}>
          <label className="text-xs font-medium text-[var(--text-secondary)] tracking-wide">
            {label}
          </label>
          {triggerButton}
        </div>
      ) : (
        triggerButton
      )}

      <Modal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title={title}
        size="sm"
      >
        <div className="space-y-3">
          <SearchInput
            placeholder={placeholder}
            value={searchTerm}
            onChange={setSearchTerm}
          />
          <div className="max-h-72 overflow-y-auto space-y-1 pr-0.5">
            {filteredOptions.length === 0 ? (
              <p className="py-6 text-center text-sm text-[var(--text-muted)]">
                {emptyMessage}
              </p>
            ) : (
              filteredOptions.map((option) => {
                const isSelected = option.id === value;
                return (
                  <button
                    key={option.id || '__all__'}
                    type="button"
                    onClick={() => {
                      onChange(option.id);
                      setIsOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 min-h-[48px] rounded-xl border text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[var(--accent-soft)] border-[var(--accent)]'
                        : 'border-transparent hover:bg-[var(--surface-subtle)]'
                    }`}
                  >
                    {renderBadge(option, 'md')}
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold text-[var(--text-primary)] truncate">
                        {option.label}
                      </div>
                      {option.subtitle && (
                        <div className="text-xs text-[var(--text-muted)] truncate">
                          {option.subtitle}
                        </div>
                      )}
                    </div>
                    {isSelected && <Check size={16} className="text-[var(--accent)] shrink-0" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      </Modal>
    </>
  );
};
