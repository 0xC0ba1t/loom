import { StyleSheet, View } from 'react-native'

import { colors, radius } from '../core/theme'
import { AppText } from './AppText'
import { Icon, type IconName } from './Icon'

/** A small label for paper (default) or walnut (onDark). */
export function Chip({ label, icon, onDark }: { label: string; icon?: IconName; onDark?: boolean }) {
  const fg = onDark ? colors.lightMuted : colors.inkSoft
  return (
    <View style={[styles.chip, { borderColor: onDark ? colors.walnutLine : colors.line }]}>
      {icon ? <Icon name={icon} size={13} color={fg} /> : null}
      <AppText variant="meta" style={{ color: fg }}>
        {label}
      </AppText>
    </View>
  )
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 9,
    height: 26,
    borderRadius: radius.sm,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
})
