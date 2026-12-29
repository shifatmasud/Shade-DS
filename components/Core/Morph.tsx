/**
 * Morph — the one shared layout-morph pattern for Shade-DS
 * (2026-12-29: "Morph animate layout size/position changes, no
 * jumpcuts; layout animations propagate nested both ways").
 *
 * Framer Motion native propagation, zero fade/opacity animation:
 * - `MorphGroup` (LayoutGroup) scopes a list/tree so a child that
 *   grows, shrinks, appears or leaves morphs its siblings and
 *   ancestors with it instead of jumpcutting them.
 * - `Morph` is a motion.div with `layout` (size + position morph).
 *   Pass `layoutDependency` naming what changed (active id, open
 *   state, label…) so unrelated re-renders — e.g. hover after an
 *   accordion height animation settled — never replay a stale FLIP.
 * - `MorphPosition` is `layout="position"` for children inside a
 *   morphing parent: they glide to their new place without the
 *   parent's size morph distorting (scaling) their contents.
 * - `MorphExpand` is conditional content done right: AnimatePresence
 *   + height 0 <-> auto, fully opaque, overflow hidden. The height
 *   animates in normal flow, so ancestors grow and siblings below
 *   are pushed gradually — both directions, no jumpcut, no fade,
 *   no blur, no masked slide (same recipe as Core Accordion).
 *   While open, content that changes height re-animates to the new
 *   `auto` height instead of snapping.
 *
 * Timing reuses existing Shade motion: layout spring = Button /
 * SegmentedTab spring (400/32); expand = Theme Time.3x (300ms)
 * with the Accordion ease. Reduced-motion users get instant
 * changes (duration 0), never a fade substitute.
 */
import React from 'react';
import {
  motion,
  LayoutGroup,
  AnimatePresence,
  useReducedMotion,
  type Transition,
} from 'framer-motion';

export const morphTransition: Transition = {
  type: 'spring',
  stiffness: 400,
  damping: 32,
};

/** Theme.tsx Time.3x = 300ms, Accordion ease (slight overshoot). */
export const morphExpandTransition: Transition = {
  duration: shadeTime['3x'] / 1000,
  ease: [0.34, 1.25, 0.64, 1],
};

const instant: Transition = { duration: 0 };

export interface MorphGroupProps {
  /** Scopes layoutId + layout propagation; omit for a local group. */
  id?: string;
  children: React.ReactNode;
}

export const MorphGroup: React.FC<MorphGroupProps> = ({ id, children }) => (
  <LayoutGroup id={id}>{children}</LayoutGroup>
);

type MotionDivProps = React.ComponentProps<typeof motion.div>;

export interface MorphProps extends Omit<MotionDivProps, 'layout'> {
  /**
   * What changed size/position (active id, open, label…). Layout
   * morphs only when this changes; omit to morph on every render.
   */
  layoutDependency?: unknown;
  /** 'size' morphs size only — right for roots whose position is
   *  owned by flow/ancestors. Default true = size + position. */
  layout?: boolean | 'size' | 'position' | 'preserve-aspect';
}

export const Morph = React.forwardRef<HTMLDivElement, MorphProps>(
  ({ layout = true, layoutDependency, transition, ...rest }, ref) => {
    const reducedMotion = useReducedMotion();
    return (
      <motion.div
        ref={ref}
        layout={layout}
        layoutDependency={layoutDependency}
        transition={reducedMotion ? instant : { ...morphTransition, ...transition }}
        {...rest}
      />
    );
  },
);
Morph.displayName = 'Morph';

/** Child of a morphing parent: glides, never distorts. */
export const MorphPosition = React.forwardRef<
  HTMLDivElement,
  Omit<MorphProps, 'layout'>
>((props, ref) => <Morph ref={ref} layout="position" {...props} />);
MorphPosition.displayName = 'MorphPosition';

export interface MorphExpandProps {
  open: boolean;
  /** Style for the inner content wrapper (padding etc.). */
  style?: React.CSSProperties;
  children: React.ReactNode;
}

export const MorphExpand: React.FC<MorphExpandProps> = ({ open, style, children }) => {
  const reducedMotion = useReducedMotion();
  // Settled (upstream Accordion): once height lands, overflow goes
  // visible so dropdowns/popovers inside are not clipped; hidden
  // again while collapsing/exiting. Zero fade throughout.
  const [settled, setSettled] = React.useState(false);
  return (
    <AnimatePresence initial={false} onExitComplete={() => setSettled(false)}>
      {open && (
        <motion.div
          key="morph-expand"
          layout="position"
          layoutDependency={open}
          initial={{ height: 0 }}
          animate={{ height: 'auto' }}
          exit={{ height: 0 }}
          transition={
            reducedMotion
              ? instant
              : { height: morphExpandTransition }
          }
          onAnimationComplete={() => { if (open) setSettled(true); }}
          style={{ overflow: settled && open ? 'visible' : 'hidden' }}
        >
          <MorphPosition style={style}>{children}</MorphPosition>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default Morph;
