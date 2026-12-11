"use client";
import { Info, LinkSimple, ShoppingCart, Camera, SnapchatLogo, PaperPlaneTilt, Robot, PhoneX, FacebookLogo, InstagramLogo, TiktokLogo, YoutubeLogo, Desktop, ArrowCounterClockwise, TextAa, Layout, SquaresFour, Swatches, Code, Image as ImageIcon, Moon,
  House, ClipboardText, Package, ChartLineUp, Truck, Megaphone, ShieldCheck, Palette, CreditCard, GearSix, Crown, SignOut, Storefront,
  Phone, Copy, ArrowSquareOut, Plus, DownloadSimple, Check, Lightning, User, Tag, MapPin, DeviceMobile, List, Trash, Prohibit, PencilSimple,
  Eye, MagnifyingGlass, ArrowsClockwise, LockSimple, WhatsappLogo, Gift, Money, Buildings, X, Note, WarningCircle, ArrowsCounterClockwise,
  Sparkle, ShoppingBag, Globe, Wallet, Bell, RocketLaunch, Stack, Headset, Star, EnvelopeSimple, UploadSimple, Users, TrendUp, Receipt, Funnel,
  CaretLeft, CaretDown, ChartPie, Clock, Fire, PlugsConnected, Target, PaintBrush,
} from "@phosphor-icons/react";

const M = {
  home: House, orders: ClipboardText, box: Package, chart: ChartLineUp, truck: Truck, megaphone: Megaphone, shield: ShieldCheck, palette: Palette,
  card: CreditCard, settings: GearSix, crown: Crown, logout: SignOut, store: Storefront, phone: Phone, copy: Copy, external: ArrowSquareOut,
  plus: Plus, download: DownloadSimple, upload: UploadSimple, check: Check, zap: Lightning, users: User, team: Users, tag: Tag, map: MapPin,
  mobile: DeviceMobile, menu: List, trash: Trash, ban: Prohibit, edit: PencilSimple, eye: Eye, search: MagnifyingGlass, refresh: ArrowsClockwise,
  lock: LockSimple, whatsapp: WhatsappLogo, mail: EnvelopeSimple, gift: Gift, cash: Money, building: Buildings, x: X, note: Note, alert: WarningCircle,
  info: Info, link: LinkSimple, cart: ShoppingCart, camera: Camera, repeat: ArrowsCounterClockwise, sparkles: Sparkle, sparkle: Sparkle, send: PaperPlaneTilt, robot: Robot, phoneX: PhoneX, user: User, bag: ShoppingBag, globe: Globe, wallet: Wallet, bell: Bell, rocket: RocketLaunch, layers: Stack,
  headset: Headset, star: Star, trend: TrendUp, receipt: Receipt, filter: Funnel, caret: CaretLeft, down: CaretDown, pie: ChartPie, clock: Clock,
  fire: Fire, plug: PlugsConnected, target: Target, brush: PaintBrush, snapchat: SnapchatLogo, facebook: FacebookLogo, instagram: InstagramLogo, tiktok: TiktokLogo, youtube: YoutubeLogo, desktop: Desktop, undo: ArrowCounterClockwise, text: TextAa, layout: Layout, grid: SquaresFour, swatch: Swatches, code: Code, image: ImageIcon, moon: Moon,
};

export default function Icon({ name, size = 20, stroke, weight, style, className }) {
  const C = M[name] || Package;
  const w = weight || (name === "star" ? "fill" : stroke >= 2.4 ? "bold" : ["check", "x", "plus", "caret", "down", "menu"].includes(name) ? "bold" : "duotone");
  return <C size={size} weight={w} aria-hidden="true" style={{ flex: "none", ...style }} className={className} />;
}
