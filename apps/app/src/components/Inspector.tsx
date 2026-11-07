import { useState } from 'react'
import { ScrollView, StyleSheet, TextInput, View } from 'react-native'

import { colors, font, NOTE_HEX, radius, shadow } from '../core/theme'
import type { ImageFilters, Item } from '../core/types'
import type { AlignOp } from '../core/arrange'
import { AppText } from './AppText'
import { Icon, type IconName } from './Icon'
import { IconButton } from './IconButton'
import { PressableScale } from './PressableScale'
import { Reveal } from './Reveal'
import { Slider } from './Slider'

export type InspectorActions = {
  patch: (patch: Partial<Item>, key?: string) => void
  patchFilters: (f: Partial<ImageFilters>) => void
  align: (op: AlignOp) => void
  distribute: (axis: 'h' | 'v') => void
  matchSize: (what: 'w' | 'h' | 'both') => void
  grid: () => void
  group: () => void
  ungroup: () => void
  connect: () => void
  pullColours: () => void
  openLink: (url: string) => void
  close: () => void
}

type Props = { items: Item[]; actions: InspectorActions; floating?: boolean }

const PALETTE = ['#241D15', '#2A2118', '#8A6540', '#C8A27A', '#F3E9DA', '#FFFFFF', '#D2382B', '#E8873A', '#F6E27A', '#6FA37B', '#3F7FA6', '#1F3A8A', '#8A5FA8', '#E39AA6']
const NOTE_KEYS = Object.keys(NOTE_HEX) as (keyof typeof NOTE_HEX)[]

const PRESETS: { label: string; f: ImageFilters }[] = [
  { label: 'None', f: { brightness: 1, contrast: 1, saturate: 1, grayscale: 0, sepia: 0, blur: 0, hue: 0 } },
  { label: 'Mono', f: { grayscale: 1, contrast: 1.1 } },
  { label: 'Warm', f: { sepia: 0.35, saturate: 1.15, brightness: 1.04 } },
  { label: 'Faded', f: { contrast: 0.85, brightness: 1.1, saturate: 0.8 } },
  { label: 'Vivid', f: { contrast: 1.15, saturate: 1.5 } },
  { label: 'Cool', f: { hue: 18, saturate: 0.9, brightness: 1.03 } },
]

/** Everything you can change about the selected items. */
export function Inspector({ items, actions, floating }: Props) {
  const first = items[0]
  if (!first) return null
  const multi = items.length > 1
  const same = <T,>(k: keyof Item, fallback: T): T => {
    const get = (i: Item) => (i[k] ?? fallback) as T
    return items.every((i) => get(i) === get(first)) ? get(first) : fallback
  }
  const kinds = new Set(items.map((i) => i.kind))
  const only = (k: Item['kind']) => kinds.size === 1 && kinds.has(k)
  const hasText = items.some((i) => i.kind === 'note' || i.kind === 'text')
  const hasImage = items.some((i) => i.kind === 'image')
  const onlyConn = only('connector')
  const grouped = items.some((i) => i.group)
  const p = actions.patch
  const f = first.filters ?? {}

  const body = (
    <View style={styles.body}>
      {!multi ? <LineField label="Layer name" value={first.name ?? ''} onCommit={(v) => p({ name: v || undefined })} /> : null}
      {onlyConn ? (
        <Section title="Connection">
          <Seg label="Arrow" value={first.arrow ?? 'none'} options={[['none', 'None'], ['end', 'One end'], ['both', 'Both ends']]} onChange={(v) => p({ arrow: v as Item['arrow'] })} />
          <Seg label="Line" value={first.curve ? 'curve' : 'line'} options={[['line', 'Straight'], ['curve', 'Curved']]} onChange={(v) => p({ curve: v === 'curve' })} />
          <Seg label="Stroke" value={first.dash ? 'dash' : 'solid'} options={[['solid', 'Solid'], ['dash', 'Dashed']]} onChange={(v) => p({ dash: v === 'dash' })} />
          <Slider label="Thickness" value={first.borderWidth ?? 3} min={1} max={16} step={1} format={(v) => `${Math.round(v)}`} onChange={(v) => p({ borderWidth: v }, 'width')} />
          <AppText variant="label" tone="soft">
            Colour
          </AppText>
          <ColorRow value={first.borderColor ?? '#2A2118'} onChange={(c) => p({ borderColor: c })} />
          <LineField label="Label" value={first.text ?? ''} onCommit={(v) => p({ text: v || undefined })} />
        </Section>
      ) : null}
      {multi ? (
        <Section title="Arrange">
          <View style={styles.iconRow}>
            {(
              [
                ['alignLeft', 'Align left', 'left'],
                ['alignCenter', 'Align centres', 'center'],
                ['alignRight', 'Align right', 'right'],
                ['alignTop', 'Align top', 'top'],
                ['alignMiddle', 'Align middles', 'middle'],
                ['alignBottom', 'Align bottom', 'bottom'],
              ] as [IconName, string, AlignOp][]
            ).map(([icon, label, op]) => (
              <IconButton key={op} name={icon} label={label} tone="light" size={34} tipSide="top" onPress={() => actions.align(op)} />
            ))}
          </View>
          <View style={styles.iconRow}>
            <IconButton name="distributeH" label="Space evenly across" tone="light" size={34} tipSide="top" onPress={() => actions.distribute('h')} disabled={items.length < 3} />
            <IconButton name="distributeV" label="Space evenly down" tone="light" size={34} tipSide="top" onPress={() => actions.distribute('v')} disabled={items.length < 3} />
            <Chipbtn label="Same width" onPress={() => actions.matchSize('w')} />
            <Chipbtn label="Same height" onPress={() => actions.matchSize('h')} />
            <Chipbtn label="Tidy grid" onPress={actions.grid} />
          </View>
          <View style={styles.iconRow}>
            <Chipbtn label="Group" onPress={actions.group} />
            {grouped ? <Chipbtn label="Ungroup" onPress={actions.ungroup} /> : null}
            {items.filter((i) => i.kind !== 'connector').length === 2 ? <Chipbtn label="Connect the two" onPress={actions.connect} /> : null}
          </View>
        </Section>
      ) : onlyConn ? null : (
        <Section title="Position and size">
          <View style={styles.grid2}>
            <NumField label="X" value={first.x} onCommit={(v) => p({ x: v })} />
            <NumField label="Y" value={first.y} onCommit={(v) => p({ y: v })} />
            <NumField label="Width" value={first.w} min={12} onCommit={(v) => p({ w: v })} />
            <NumField label="Height" value={first.h} min={12} onCommit={(v) => p({ h: v })} />
          </View>
          <Slider label="Rotation" value={Math.round(first.rotation)} min={-180} max={180} step={1} neutral={0} format={(v) => `${v}°`} onChange={(v) => p({ rotation: v }, 'rot')} />
        </Section>
      )}

      {onlyConn ? null : (
      <Section title="Appearance">
        <Slider label="Opacity" value={same('opacity', 1)} min={0.05} max={1} neutral={1} format={(v) => `${Math.round(v * 100)}%`} onChange={(v) => p({ opacity: v }, 'opacity')} />
        {!only('text') ? <Slider label="Corner radius" value={same('radius', 0)} min={0} max={120} step={1} neutral={0} format={(v) => `${Math.round(v)}`} onChange={(v) => p({ radius: v }, 'radius')} /> : null}
        <Slider label="Border" value={same('borderWidth', 0)} min={0} max={24} step={1} neutral={0} format={(v) => `${Math.round(v)}`} onChange={(v) => p({ borderWidth: v }, 'border')} />
        {same('borderWidth', 0) > 0 ? <ColorRow value={first.borderColor ?? '#241D15'} onChange={(c) => p({ borderColor: c })} /> : null}
        <Seg
          label="Shadow"
          value={same<string>('shadow', first.kind === 'image' ? 'lifted' : 'soft')}
          options={[
            ['none', 'None'],
            ['soft', 'Soft'],
            ['lifted', 'Lifted'],
          ]}
          onChange={(v) => p({ shadow: v as Item['shadow'] })}
        />
        <View style={styles.iconRow}>
          <Toggle icon="flipH" label="Flip across" on={!!first.flipX} onPress={() => p({ flipX: !first.flipX })} />
          <Toggle icon="flipV" label="Flip down" on={!!first.flipY} onPress={() => p({ flipY: !first.flipY })} />
          <Toggle icon="lock" label="Lock in place" on={!!first.locked} onPress={() => p({ locked: !first.locked })} />
          {kinds.has('text') && kinds.size === 1 ? null : <Toggle icon="spark" label="Push-pin" on={first.pin ?? (first.kind !== 'shape' && first.kind !== 'text')} onPress={() => p({ pin: !(first.pin ?? (first.kind !== 'shape' && first.kind !== 'text')) })} hideIcon="pin" />}
        </View>
      </Section>
      )}

      {hasImage ? (
        <Section title="Picture">
          {!multi ? <Chipbtn label="Pull its colours into a strip" onPress={actions.pullColours} /> : null}
          {!multi && first.credit ? <AppText variant="meta" tone="muted">{first.credit}</AppText> : null}
          <Seg
            label="Fit"
            value={same<string>('fit', 'cover')}
            options={[
              ['cover', 'Fill frame'],
              ['contain', 'Show all'],
            ]}
            onChange={(v) => p({ fit: v as Item['fit'] })}
          />
          <Seg
            label="Photo mount"
            value={first.mount === false ? 'off' : 'on'}
            options={[
              ['on', 'White border'],
              ['off', 'None'],
            ]}
            onChange={(v) => p({ mount: v === 'on' })}
          />
          {!multi && first.mount !== false ? <LineField label="Caption" value={first.caption ?? ''} onCommit={(v) => p({ caption: v })} /> : null}
          <AppText variant="label" tone="soft" style={{ marginTop: 6 }}>
            Look
          </AppText>
          <View style={styles.chips}>
            {PRESETS.map((pr) => (
              <Chipbtn key={pr.label} label={pr.label} onPress={() => actions.patchFilters({ brightness: 1, contrast: 1, saturate: 1, grayscale: 0, sepia: 0, blur: 0, hue: 0, ...pr.f })} />
            ))}
          </View>
          <Slider label="Brightness" value={f.brightness ?? 1} min={0.2} max={2} neutral={1} onChange={(v) => actions.patchFilters({ brightness: v })} />
          <Slider label="Contrast" value={f.contrast ?? 1} min={0.2} max={2} neutral={1} onChange={(v) => actions.patchFilters({ contrast: v })} />
          <Slider label="Colour" value={f.saturate ?? 1} min={0} max={2.5} neutral={1} onChange={(v) => actions.patchFilters({ saturate: v })} />
          <Slider label="Black and white" value={f.grayscale ?? 0} min={0} max={1} neutral={0} format={(v) => `${Math.round(v * 100)}%`} onChange={(v) => actions.patchFilters({ grayscale: v })} />
          <Slider label="Sepia" value={f.sepia ?? 0} min={0} max={1} neutral={0} format={(v) => `${Math.round(v * 100)}%`} onChange={(v) => actions.patchFilters({ sepia: v })} />
          <Slider label="Hue" value={f.hue ?? 0} min={-180} max={180} step={1} neutral={0} format={(v) => `${Math.round(v)}°`} onChange={(v) => actions.patchFilters({ hue: v })} />
          <Slider label="Blur" value={f.blur ?? 0} min={0} max={20} step={0.5} neutral={0} onChange={(v) => actions.patchFilters({ blur: v })} />
        </Section>
      ) : null}

      {hasText ? (
        <Section title={only('text') ? 'Heading' : 'Text'}>
          {!multi ? <LineField label="Words" value={first.text ?? ''} multiline onCommit={(v) => p({ text: v })} /> : null}
          <Slider label="Size" value={same('fontSize', first.kind === 'text' ? 34 : 16)} min={8} max={200} step={1} format={(v) => `${Math.round(v)}`} onChange={(v) => p({ fontSize: v }, 'size')} />
          <View style={styles.iconRow}>
            <Toggle icon="bold" label="Bold" on={first.kind === 'text' ? first.bold !== false : !!first.bold} onPress={() => p({ bold: first.kind === 'text' ? first.bold === false : !first.bold })} />
            <Toggle icon="italic" label="Italic" on={!!first.italic} onPress={() => p({ italic: !first.italic })} />
            <Toggle icon="alignLeft" label="Align left" on={(first.align ?? 'left') === 'left'} onPress={() => p({ align: 'left' })} />
            <Toggle icon="alignCenter" label="Centre" on={first.align === 'center'} onPress={() => p({ align: 'center' })} />
            <Toggle icon="alignRight" label="Align right" on={first.align === 'right'} onPress={() => p({ align: 'right' })} />
          </View>
          <Slider label="Line spacing" value={same('lineHeight', first.kind === 'text' ? 1.1 : 1.5)} min={0.9} max={2.4} format={(v) => v.toFixed(2)} onChange={(v) => p({ lineHeight: v }, 'lh')} />
          <Slider label="Letter spacing" value={same('tracking', 0)} min={-4} max={16} step={0.25} neutral={0} onChange={(v) => p({ tracking: v }, 'tr')} />
          <AppText variant="label" tone="soft">
            Text colour
          </AppText>
          <ColorRow value={first.textColor ?? (first.kind === 'text' ? '#2A2118' : '#1F3A8A')} onChange={(c) => p({ textColor: c })} />
          <AppText variant="label" tone="soft">
            {first.kind === 'note' ? 'Paper' : 'Background'}
          </AppText>
          {first.kind === 'note' ? (
            <View style={styles.chips}>
              {NOTE_KEYS.map((k) => (
                <PressableScale key={k} haptic="none" onPress={() => p({ color: k, fill: undefined })} accessibilityLabel={`${k} paper`} style={[styles.dot, { backgroundColor: NOTE_HEX[k] }, !first.fill && (first.color ?? 'butter') === k && styles.dotOn]} />
              ))}
            </View>
          ) : null}
          <ColorRow value={first.fill ?? ''} allowNone onChange={(c) => p({ fill: c || undefined })} />
        </Section>
      ) : null}

      {only('link') && !multi ? (
        <Section title="Link">
          <LineField label="Address" value={first.url ?? ''} onCommit={(v) => p({ url: v })} />
          <LineField label="Title" value={first.text ?? ''} onCommit={(v) => p({ text: v })} />
          <LineField label="Note" value={first.caption ?? ''} onCommit={(v) => p({ caption: v })} />
          <Chipbtn label="Open the link" onPress={() => actions.openLink(first.url ?? '')} />
        </Section>
      ) : null}

      {only('frame') ? (
        <Section title="Section">
          {!multi ? <LineField label="Title" value={first.text ?? ''} onCommit={(v) => p({ text: v })} /> : null}
          <Slider label="Title size" value={first.fontSize ?? 15} min={10} max={48} step={1} format={(v) => `${Math.round(v)}`} onChange={(v) => p({ fontSize: v }, 'fs')} />
          <AppText variant="label" tone="soft">
            Fill
          </AppText>
          <ColorRow value={first.fill ?? ''} allowNone onChange={(c) => p({ fill: c || 'transparent' })} />
          <AppText variant="label" tone="soft">
            Outline
          </AppText>
          <ColorRow value={first.borderColor ?? '#F3E9DA'} onChange={(c) => p({ borderColor: c })} />
          <Seg label="Outline style" value={first.dash ? 'dash' : 'solid'} options={[['solid', 'Solid'], ['dash', 'Dashed']]} onChange={(v) => p({ dash: v === 'dash' })} />
          <AppText variant="bodySm" tone="muted">
            Moving a section moves everything inside it.
          </AppText>
        </Section>
      ) : null}

      {only('shape') ? (
        <Section title="Shape">
          <Seg
            label="Kind"
            value={first.shapeKind ?? 'rect'}
            options={[
              ['rect', 'Rectangle'],
              ['ellipse', 'Ellipse'],
            ]}
            onChange={(v) => p({ shapeKind: v as Item['shapeKind'] })}
          />
          <AppText variant="label" tone="soft">
            Fill
          </AppText>
          <ColorRow value={first.fill ?? '#8A6540'} onChange={(c) => p({ fill: c })} />
        </Section>
      ) : null}

      {only('swatch') && !multi ? (
        <Section title="Colours">
          <View style={styles.chips}>
            {(first.colors ?? []).map((hex, i) => (
              <ColorChip
                key={i}
                value={hex}
                onChange={(c) => p({ colors: (first.colors ?? []).map((x, j) => (j === i ? c : x)) })}
              />
            ))}
          </View>
          <Chipbtn label="Add a colour" onPress={() => p({ colors: [...(first.colors ?? []), '#D9C7A3'].slice(0, 8) })} />
        </Section>
      ) : null}
    </View>
  )

  const panel = (
    <View style={[styles.panel, floating && styles.floating, floating && shadow('lg')]}>
      <View style={styles.head}>
        <AppText variant="h3" tone="blue" style={{ flex: 1 }}>
          {multi ? `${items.length} items` : first.kind === 'text' ? 'Heading' : first.kind === 'swatch' ? 'Colour strip' : first.kind[0]!.toUpperCase() + first.kind.slice(1)}
        </AppText>
        <IconButton name="close" label="Close panel" tone="light" size={32} onPress={actions.close} keys="F" />
      </View>
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {body}
      </ScrollView>
    </View>
  )
  return floating ? <Reveal kind="slideRight" pointerEvents="box-none" style={StyleSheet.absoluteFill}>{panel}</Reveal> : panel
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <AppText variant="label" tone="muted" style={styles.sectionTitle}>
        {title}
      </AppText>
      <View style={{ gap: 8 }}>{children}</View>
    </View>
  )
}

function Chipbtn({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <PressableScale haptic="none" onPress={onPress} hoverStyle={{ backgroundColor: 'rgba(36,29,21,0.07)' }} style={styles.chipBtn}>
      <AppText variant="bodySm" tone="ink">
        {label}
      </AppText>
    </PressableScale>
  )
}

function Toggle({ icon, label, on, onPress, hideIcon }: { icon: IconName; label: string; on: boolean; onPress: () => void; hideIcon?: string }) {
  return (
    <PressableScale haptic="none" tip={label} tipSide="top" onPress={onPress} hoverStyle={{ backgroundColor: on ? colors.pinSoft : 'rgba(36,29,21,0.07)' }} style={[styles.toggle, on && styles.toggleOn]}>
      {hideIcon === 'pin' ? <View style={[styles.pinGlyph, { backgroundColor: on ? colors.pin : colors.faint }]} /> : <Icon name={icon} size={17} color={on ? colors.pinDeep : colors.inkSoft} />}
    </PressableScale>
  )
}

function Seg({ label, value, options, onChange }: { label: string; value: string; options: [string, string][]; onChange: (v: string) => void }) {
  return (
    <View style={{ gap: 4 }}>
      <AppText variant="bodySm" tone="soft">
        {label}
      </AppText>
      <View style={styles.seg}>
        {options.map(([v, text]) => (
          <PressableScale key={v} haptic="none" scaleTo={1} onPress={() => onChange(v)} style={[styles.segItem, value === v && styles.segOn]}>
            <AppText variant="bodySm" style={{ color: value === v ? '#fff' : colors.ink }}>
              {text}
            </AppText>
          </PressableScale>
        ))}
      </View>
    </View>
  )
}

function NumField({ label, value, min, onCommit }: { label: string; value: number; min?: number; onCommit: (v: number) => void }) {
  const [text, setText] = useState<string | null>(null)
  const commit = () => {
    if (text === null) return
    const n = Number(text)
    if (Number.isFinite(n)) onCommit(Math.round(Math.max(min ?? -1e5, n)))
    setText(null)
  }
  return (
    <View style={styles.num}>
      <AppText variant="meta" tone="muted">
        {label}
      </AppText>
      <TextInput
        value={text ?? String(Math.round(value))}
        onChangeText={setText}
        onBlur={commit}
        onSubmitEditing={commit}
        keyboardType="numbers-and-punctuation"
        selectTextOnFocus
        style={styles.numInput}
        accessibilityLabel={label}
      />
    </View>
  )
}

function LineField({ label, value, onCommit, multiline }: { label: string; value: string; onCommit: (v: string) => void; multiline?: boolean }) {
  const [text, setText] = useState<string | null>(null)
  return (
    <View style={{ gap: 4 }}>
      <AppText variant="bodySm" tone="soft">
        {label}
      </AppText>
      <TextInput
        value={text ?? value}
        onChangeText={(t) => {
          setText(t)
          if (multiline) onCommit(t)
        }}
        onBlur={() => {
          if (text !== null && !multiline) onCommit(text)
          setText(null)
        }}
        onSubmitEditing={() => text !== null && !multiline && onCommit(text)}
        multiline={multiline}
        style={[styles.line, multiline && { minHeight: 76, textAlignVertical: 'top' }]}
      />
    </View>
  )
}

function ColorRow({ value, onChange, allowNone }: { value: string; onChange: (c: string) => void; allowNone?: boolean }) {
  const [hex, setHex] = useState<string | null>(null)
  const ok = (h: string) => /^#[0-9a-f]{6}$/i.test(h)
  return (
    <View style={{ gap: 6 }}>
      <View style={styles.chips}>
        {allowNone ? (
          <PressableScale haptic="none" onPress={() => onChange('')} tip="No background" tipSide="top" style={[styles.dot, styles.none, !value && styles.dotOn]}>
            <View style={styles.noneSlash} />
          </PressableScale>
        ) : null}
        {PALETTE.map((c) => (
          <PressableScale key={c} haptic="none" onPress={() => onChange(c)} accessibilityLabel={c} style={[styles.dot, { backgroundColor: c }, value.toLowerCase() === c.toLowerCase() && styles.dotOn]} />
        ))}
      </View>
      <TextInput
        value={hex ?? value}
        onChangeText={(t) => {
          setHex(t)
          if (ok(t)) onChange(t.toUpperCase())
        }}
        onBlur={() => setHex(null)}
        placeholder="#RRGGBB"
        placeholderTextColor={colors.faint}
        autoCapitalize="characters"
        maxLength={7}
        style={[styles.line, { fontFamily: font.medium, height: 36, minHeight: 36, paddingVertical: 6 }]}
        accessibilityLabel="Hex colour"
      />
    </View>
  )
}

function ColorChip({ value, onChange }: { value: string; onChange: (c: string) => void }) {
  const [open, setOpen] = useState(false)
  return (
    <View style={{ gap: 6 }}>
      <PressableScale haptic="none" onPress={() => setOpen((o) => !o)} style={[styles.dot, { backgroundColor: value }, open && styles.dotOn]} accessibilityLabel={`Colour ${value}`} />
      {open ? <ColorRow value={value} onChange={onChange} /> : null}
    </View>
  )
}

const styles = StyleSheet.create({
  panel: { backgroundColor: colors.card, flex: 1 },
  floating: { position: 'absolute', right: 12, top: 64, bottom: 96, width: 296, borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: colors.line, zIndex: 30 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.line },
  body: { padding: 14, gap: 18, paddingBottom: 28 },
  section: { gap: 8 },
  sectionTitle: { fontFamily: font.bold },
  iconRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' },
  grid2: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  num: { width: '48%', gap: 3 },
  numInput: { height: 34, borderWidth: 1, borderColor: colors.lineStrong, borderRadius: radius.md, paddingHorizontal: 8, fontFamily: font.medium, fontSize: 13, color: colors.ink, backgroundColor: colors.mount },
  line: { minHeight: 38, borderWidth: 1, borderColor: colors.lineStrong, borderRadius: radius.md, paddingHorizontal: 10, paddingVertical: 8, fontFamily: font.regular, fontSize: 14, color: colors.ink, backgroundColor: colors.mount },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' },
  chipBtn: { paddingHorizontal: 10, height: 30, borderRadius: radius.md, borderWidth: 1, borderColor: colors.lineStrong, alignItems: 'center', justifyContent: 'center' },
  toggle: { width: 34, height: 34, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  toggleOn: { borderColor: colors.pin, backgroundColor: colors.pinSoft },
  pinGlyph: { width: 12, height: 12, borderRadius: 6 },
  seg: { flexDirection: 'row', borderWidth: 1, borderColor: colors.lineStrong, borderRadius: radius.md, overflow: 'hidden' },
  segItem: { flex: 1, height: 32, alignItems: 'center', justifyContent: 'center' },
  segOn: { backgroundColor: colors.walnut },
  dot: { width: 24, height: 24, borderRadius: 12, borderWidth: 1, borderColor: colors.line },
  dotOn: { borderWidth: 2, borderColor: colors.pin },
  none: { backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  noneSlash: { width: 30, height: 2, backgroundColor: colors.pin, transform: [{ rotate: '-45deg' }] },
})

