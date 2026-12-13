import React, { useRef } from 'react';

/**
 * Accessible Tabs component implementing the WAI-ARIA tablist/tab pattern
 * with roving tabindex and ArrowLeft / ArrowRight / Home / End keyboard navigation.
 */
export const Tabs = ({
  tabs = [],
  activeTab,
  onChange,
  ariaLabel = 'Tabs',
  variant = 'pills', // 'pills' | 'segmented'
  idPrefix = 'tab',
}) => {
  const tabRefs = useRef([]);

  const handleKeyDown = (e, index) => {
    if (!tabs.length) return;

    let nextIndex = null;
    if (e.key === 'ArrowRight') {
      nextIndex = (index + 1) % tabs.length;
    } else if (e.key === 'ArrowLeft') {
      nextIndex = (index - 1 + tabs.length) % tabs.length;
    } else if (e.key === 'Home') {
      nextIndex = 0;
    } else if (e.key === 'End') {
      nextIndex = tabs.length - 1;
    }

    if (nextIndex !== null) {
      e.preventDefault();
      const targetTab = tabs[nextIndex];
      if (targetTab) {
        onChange(targetTab.id);
        tabRefs.current[nextIndex]?.focus();
      }
    }
  };

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={variant === 'segmented' ? 'tabs-segmented' : 'tabs-pills'}
    >
      {tabs.map((tab, index) => {
        const isActive = tab.id === activeTab;
        const buttonClasses =
          variant === 'segmented'
            ? `btn ${isActive ? 'btn-primary' : 'btn-ghost'}`
            : `btn btn-sm ${isActive ? 'btn-primary' : 'btn-outline'}`;

        return (
          <button
            key={tab.id}
            ref={(el) => {
              tabRefs.current[index] = el;
            }}
            id={`${idPrefix}-${tab.id}`}
            type="button"
            role="tab"
            aria-selected={isActive}
            aria-controls={tab.panelId}
            tabIndex={isActive ? 0 : -1}
            className={buttonClasses}
            onClick={() => onChange(tab.id)}
            onKeyDown={(e) => handleKeyDown(e, index)}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
};

export default Tabs;
