import { Platform, Text } from 'react-native';
import { SymbolView, type SFSymbol } from 'expo-symbols';

/** SF Symbol → icono de Material (Android). Lo que no esté aquí cae al glifo de texto. */
const MATERIAL: Record<string, string> = {
  'house.fill': 'home',
  'bookmark.fill': 'bookmark',
  bookmark: 'bookmark-border',
  sparkles: 'auto-awesome',
  'gearshape.fill': 'settings',
  'bubble.left.fill': 'chat',
  'person.crop.circle.fill': 'account-circle',
  magnifyingglass: 'search',
  'xmark.circle.fill': 'cancel',
  xmark: 'close',
  'chevron.left': 'arrow-back',
  'chevron.right': 'chevron-right',
  'square.and.arrow.up': 'share',
  'square.and.arrow.down': 'file-download',
  'square.and.arrow.down.fill': 'file-download',
  'checkmark.circle': 'check-circle-outline',
  'checkmark.circle.fill': 'check-circle',
  checkmark: 'check',
  'arrow.triangle.2.circlepath': 'sync',
  'bell.fill': 'notifications',
  'bell.badge.fill': 'notifications-active',
  'bell.slash': 'notifications-off',
  'list.bullet': 'view-list',
  'square.grid.2x2.fill': 'grid-view',
  'clock.arrow.circlepath': 'history',
  'gamecontroller.fill': 'sports-esports',
  'tag.fill': 'local-offer',
  'gift.fill': 'card-giftcard',
  calendar: 'event',
  trash: 'delete',
  'star.circle.fill': 'stars',
  'star.fill': 'star',
  'checkmark.shield.fill': 'verified-user',
  speedometer: 'speed',
  'square.and.arrow.up.fill': 'share',
  'wifi.slash': 'wifi-off',
  paperplane: 'send',
  'paperplane.fill': 'send',
  'info.circle.fill': 'info',
  'globe.europe.africa.fill': 'public',
  'envelope.fill': 'mail',
  'doc.text.fill': 'description',
  'lock.shield.fill': 'verified-user',
  'checkmark.seal.fill': 'verified',
  'hand.thumbsup.fill': 'thumb-up',
  hourglass: 'hourglass-top',
  'questionmark.circle.fill': 'help',
  'arrow.down.circle.fill': 'arrow-circle-down',
  'chart.line.downtrend.xyaxis': 'trending-down',
  'cart.fill': 'shopping-cart',
  'wifi.exclamationmark': 'wifi-off',
  'exclamationmark.triangle.fill': 'warning',
};

/**
 * Icono del sistema: SF Symbols en iPhone, Material Icons en Android; en web o si no hay símbolo, un glifo de texto.
 * SF Symbols es un módulo nativo: exige el .ipa 0.4.0.
 */
export function Icon({ symbol, glyph, size = 18, color, weight = 'semibold' }: { symbol: SFSymbol; glyph: string; size?: number; color: string; weight?: 'regular' | 'medium' | 'semibold' | 'bold' }) {
  if (Platform.OS === 'ios') {
    return <SymbolView name={symbol} size={size} tintColor={color} weight={weight} resizeMode="scaleAspectFit" style={{ width: size, height: size }} />;
  }
  const name = Platform.OS === 'android' ? MATERIAL[symbol as string] : undefined;
  if (name) {
    // Carga perezosa: en iPhone este módulo nunca se importa.
    const { MaterialIcons } = require('@expo/vector-icons') as typeof import('@expo/vector-icons');
    return <MaterialIcons name={name as never} size={size + 2} color={color} />;
  }
  return <Text style={{ color, fontSize: size, fontWeight: '700', lineHeight: size + 2 }}>{glyph}</Text>;
}
