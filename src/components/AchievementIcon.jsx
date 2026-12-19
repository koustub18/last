import {
  CalendarCheck,
  CheckCircle2,
  Clock,
  Code2,
  Flame,
  Medal,
  Play,
  ShieldCheck,
  Target,
  Trophy,
} from 'lucide-react'

const ICONS = {
  Play,
  CheckCircle2,
  Flame,
  Code2,
  Target,
  Trophy,
  Clock,
  CalendarCheck,
  ShieldCheck,
  Medal,
}

export function AchievementIcon({ name, className }) {
  const Icon = ICONS[name] ?? Trophy
  return <Icon className={className} aria-hidden="true" />
}
