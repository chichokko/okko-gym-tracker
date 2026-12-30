import React from 'react';
import { DropdownMenu } from './dropdown-menu';
import { Card } from './card';
import { SkeletonCard } from './skeleton';
import { LucideIcon } from 'lucide-react';
import { SwipeableCard, SwipeAction } from './swipeable-card';

interface CardField<T> {
  key: string;
  render: (item: T) => React.ReactNode;
  className?: string;
}

interface ActionItem {
  label: string;
  icon?: LucideIcon;
  onClick: () => void;
  variant?: 'default' | 'danger';
}

interface SwipeActionConfig {
  left?: SwipeAction;
  right?: SwipeAction;
}

interface MobileCardListProps<T> {
  data: T[];
  keyExtractor: (item: T) => string;
  titleField: (item: T) => React.ReactNode;
  subtitleField?: (item: T) => React.ReactNode;
  metaFields?: CardField<T>[];
  getActions?: (item: T) => ActionItem[];
  getSwipeActions?: (item: T) => SwipeActionConfig | undefined;
  isLoading?: boolean;
  loadingCount?: number;
  emptyMessage?: string;
  onCardClick?: (item: T) => void;
}

export function MobileCardList<T>({
  data,
  keyExtractor,
  titleField,
  subtitleField,
  metaFields = [],
  getActions,
  getSwipeActions,
  isLoading = false,
  loadingCount = 3,
  emptyMessage = 'No hay datos disponibles.',
  onCardClick,
}: MobileCardListProps<T>) {
  if (isLoading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: loadingCount }).map((_, i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="py-12 text-center text-sm text-[var(--text-secondary)]">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {data.map((item) => {
        const actions = getActions ? getActions(item) : [];
        const swipe = getSwipeActions ? getSwipeActions(item) : undefined;

        const card = (
          <Card
            key={keyExtractor(item)}
            className="relative flex flex-col justify-between hover:border-[var(--border-strong)] transition-colors duration-150"
            onClick={onCardClick ? () => onCardClick(item) : undefined}
          >
            <div>
              <div className="flex justify-between items-start gap-2 mb-1">
                <div className="font-display font-bold text-base text-[var(--text-primary)] line-clamp-1 pr-8">
                  {titleField(item)}
                </div>
                {actions.length > 0 && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="absolute top-2.5 right-2.5 z-10"
                  >
                    <DropdownMenu items={actions} />
                  </div>
                )}
              </div>

              {subtitleField && (
                <div className="text-xs text-[var(--text-secondary)] mb-2.5 font-medium">
                  {subtitleField(item)}
                </div>
              )}

              {metaFields.length > 0 && (
                <div className="pt-2.5 border-t border-[var(--border)] space-y-1">
                  {metaFields.map((field, idx) => (
                    <div
                      key={idx}
                      className={`text-xs ${field.className || 'text-[var(--text-secondary)]'}`}
                    >
                      {field.render(item)}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Card>
        );

        return swipe ? (
          <SwipeableCard
            key={keyExtractor(item)}
            onSwipeLeft={swipe.left}
            onSwipeRight={swipe.right}
          >
            {card}
          </SwipeableCard>
        ) : (
          card
        );
      })}
    </div>
  );
}
