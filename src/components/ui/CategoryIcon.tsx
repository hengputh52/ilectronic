import {
  BatteryCharging,
  Box,
  Cable,
  Camera,
  Cpu,
  Gamepad2,
  HardDrive,
  Headphones,
  Keyboard,
  Laptop,
  Monitor,
  Mouse,
  PcCase,
  Plug,
  Printer,
  Router,
  Smartphone,
  Speaker,
  Tablet,
  Tv,
  Watch,
} from 'lucide-react'

interface CategoryIconProps {
  category?: string | null
  className?: string
  strokeWidth?: number
}

export function CategoryIcon({
  category,
  className = 'h-5 w-5 text-[#111315]',
  strokeWidth = 1.5,
}: CategoryIconProps) {
  const c = (category ?? '').trim().toLowerCase()
  const props = { className, strokeWidth }

  // Exact matches for canonical backend categories first (avoids substring collisions like headphones -> phone)
  switch (c) {
    case 'phone':
    case 'phones':
    case 'smartphone':
    case 'smartphones':
    case 'mobile':
      return <Smartphone {...props} />
    case 'headphones':
    case 'headphone':
    case 'headset':
    case 'earbuds':
    case 'earphones':
      return <Headphones {...props} />
    case 'laptop':
    case 'laptops':
    case 'notebook':
      return <Laptop {...props} />
    case 'pc':
    case 'desktop':
    case 'desktops':
    case 'workstation':
      return <PcCase {...props} />
    case 'tablet':
    case 'tablets':
    case 'ipad':
      return <Tablet {...props} />
    case 'tv':
    case 'tvs':
    case 'television':
      return <Tv {...props} />
    case 'monitor':
    case 'monitors':
    case 'display':
      return <Monitor {...props} />
    case 'smartwatch':
    case 'smartwatches':
    case 'watch':
    case 'wearable':
      return <Watch {...props} />
    case 'charger':
    case 'chargers':
    case 'adapter':
      return <Plug {...props} />
    case 'power_bank':
    case 'powerbank':
    case 'power bank':
    case 'battery':
      return <BatteryCharging {...props} />
    case 'printer':
    case 'printers':
    case 'scanner':
      return <Printer {...props} />
    case 'speaker':
    case 'speakers':
    case 'audio':
      return <Speaker {...props} />
    case 'accessories':
    case 'accessory':
    case 'cable':
    case 'cables':
      return <Cable {...props} />
    case 'other':
      return <Box {...props} />
    default:
      break
  }

  // Fallback keyword matching (ordered carefully to prevent collisions)
  if (c.includes('headphone') || c.includes('earbud') || c.includes('earphone') || c.includes('headset')) {
    return <Headphones {...props} />
  }
  if (c.includes('smartwatch') || c.includes('watch') || c.includes('wearable')) {
    return <Watch {...props} />
  }
  if (c.includes('tablet') || c.includes('ipad')) return <Tablet {...props} />
  if (c.includes('laptop') || c.includes('notebook') || c.includes('macbook')) {
    return <Laptop {...props} />
  }
  if (c.includes('phone') || c.includes('mobile')) return <Smartphone {...props} />
  if (c.includes('power_bank') || c.includes('power bank') || c.includes('battery')) {
    return <BatteryCharging {...props} />
  }
  if (c.includes('charger') || c.includes('adapter') || c.includes('plug')) {
    return <Plug {...props} />
  }
  if (c.includes('printer')) return <Printer {...props} />
  if (c.includes('speaker') || c.includes('soundbar') || c.includes('audio')) {
    return <Speaker {...props} />
  }
  if (c.includes('monitor') || c.includes('display')) return <Monitor {...props} />
  if (c.includes('tv') || c.includes('television')) return <Tv {...props} />
  if (c.includes('pc') || c.includes('desktop') || c.includes('tower')) {
    return <PcCase {...props} />
  }
  if (c.includes('keyboard')) return <Keyboard {...props} />
  if (c.includes('mouse')) return <Mouse {...props} />
  if (c.includes('camera') || c.includes('webcam')) return <Camera {...props} />
  if (c.includes('gaming') || c.includes('console') || c.includes('controller')) {
    return <Gamepad2 {...props} />
  }
  if (c.includes('router') || c.includes('wifi') || c.includes('network')) {
    return <Router {...props} />
  }
  if (c.includes('storage') || c.includes('ssd') || c.includes('drive')) {
    return <HardDrive {...props} />
  }
  if (c.includes('accessor') || c.includes('cable') || c.includes('hub')) {
    return <Cable {...props} />
  }
  if (c.includes('other')) return <Box {...props} />
  return <Cpu {...props} />
}
