import {
  Atom,
  Beaker,
  BookOpen,
  Dna,
  Factory,
  Flame,
  FlaskConical,
  GraduationCap,
  Hexagon,
  Layers,
  Leaf,
  Microscope,
  Sparkles,
  TestTube2,
  Waves,
} from 'lucide-react';

const ICON_MAP = {
  Hexagon,
  Atom,
  Flame,
  Beaker,
  Waves,
  TestTube2,
  Leaf,
  Microscope,
  Factory,
  FlaskConical,
  BookOpen,
  GraduationCap,
  Sparkles,
  Layers,
  Dna,
};

export function CategoryIcon({ name, className = 'h-5 w-5' }) {
  const Icon = ICON_MAP[name] || FlaskConical;
  return <Icon className={className} aria-hidden="true" />;
}
