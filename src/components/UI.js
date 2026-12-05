import React from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SHADOW } from '../theme/tokens';

export function Card({ children, style }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Badge({ label, tone = 'primary', icon }) {
  const palette = {
    primary: { bg: COLORS.primarySoft, text: COLORS.primaryDark },
    success: { bg: COLORS.successSoft, text: COLORS.success },
    warning: { bg: COLORS.warningSoft, text: COLORS.warning },
    danger: { bg: COLORS.dangerSoft, text: COLORS.danger },
    neutral: { bg: COLORS.surfaceMuted, text: COLORS.textSecondary }
  }[tone] || { bg: COLORS.primarySoft, text: COLORS.primaryDark };

  return (
    <View style={[styles.badge, { backgroundColor: palette.bg }]}>
      {icon ? <Ionicons name={icon} size={12} color={palette.text} /> : null}
      <Text style={[styles.badgeText, { color: palette.text }]}>{label}</Text>
    </View>
  );
}

export function PrimaryButton({
  title,
  onPress,
  loading = false,
  disabled = false,
  variant = 'primary',
  icon,
  style
}) {
  const stylesByVariant = {
    primary: { bg: COLORS.primary, text: COLORS.white, border: COLORS.primary },
    secondary: { bg: COLORS.surfaceMuted, text: COLORS.text, border: COLORS.border },
    danger: { bg: COLORS.danger, text: COLORS.white, border: COLORS.danger },
    outline: { bg: 'transparent', text: COLORS.primary, border: COLORS.primary },
    google: { bg: COLORS.white, text: COLORS.text, border: COLORS.borderStrong },
    facebook: { bg: COLORS.facebook, text: COLORS.white, border: COLORS.facebook }
  }[variant] || { bg: COLORS.primary, text: COLORS.white, border: COLORS.primary };

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: stylesByVariant.bg,
          borderColor: stylesByVariant.border,
          opacity: disabled || loading ? 0.58 : pressed ? 0.86 : 1
        },
        style
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={stylesByVariant.text} />
      ) : (
        <View style={styles.buttonInner}>
          {icon ? <Ionicons name={icon} size={18} color={stylesByVariant.text} /> : null}
          <Text style={[styles.buttonText, { color: stylesByVariant.text }]}>{title}</Text>
        </View>
      )}
    </Pressable>
  );
}

export function InputField({
  label,
  value,
  onChangeText,
  placeholder,
  secureTextEntry = false,
  keyboardType = 'default',
  autoCapitalize = 'sentences',
  icon,
  rightElement,
  helperText,
  editable = true
}) {
  return (
    <View style={styles.fieldGroup}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={[styles.inputWrapper, !editable && styles.inputDisabled]}>
        {icon ? <Ionicons name={icon} size={18} color={COLORS.textMuted} /> : null}
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={COLORS.textMuted}
          secureTextEntry={secureTextEntry}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          editable={editable}
          style={styles.input}
        />
        {rightElement}
      </View>
      {helperText ? <Text style={styles.helperText}>{helperText}</Text> : null}
    </View>
  );
}

export function AlertBanner({ type = 'error', message, detalles = [], onClose }) {
  if (!message) return null;
  const theme =
    type === 'success'
      ? { bg: COLORS.successSoft, border: '#A7F3D0', text: COLORS.success, icon: 'checkmark-circle' }
      : type === 'warning'
        ? { bg: COLORS.warningSoft, border: '#FDE68A', text: COLORS.warning, icon: 'alert-circle' }
        : { bg: COLORS.dangerSoft, border: '#FECACA', text: COLORS.danger, icon: 'warning' };

  return (
    <View style={[styles.alert, { backgroundColor: theme.bg, borderColor: theme.border }]}>
      <Ionicons name={theme.icon} size={18} color={theme.text} style={{ marginTop: 1 }} />
      <View style={{ flex: 1 }}>
        <Text style={[styles.alertText, { color: theme.text }]}>{message}</Text>
        {Array.isArray(detalles) && detalles.length > 0 ? (
          <View style={{ marginTop: 4, gap: 2 }}>
            {detalles.map((d, idx) => (
              <Text key={idx} style={[styles.alertDetail, { color: theme.text }]}>
                • {String(d)}
              </Text>
            ))}
          </View>
        ) : null}
      </View>
      {onClose ? (
        <Pressable onPress={onClose} hitSlop={8}>
          <Ionicons name="close" size={16} color={theme.text} />
        </Pressable>
      ) : null}
    </View>
  );
}

export function EmptyState({ icon = 'folder-open-outline', title, subtitle, action }) {
  return (
    <View style={styles.emptyBox}>
      <View style={styles.emptyIconCircle}>
        <Ionicons name={icon} size={28} color={COLORS.primary} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      {subtitle ? <Text style={styles.emptySubtitle}>{subtitle}</Text> : null}
      {action ? <View style={{ marginTop: 14, width: '100%' }}>{action}</View> : null}
    </View>
  );
}

export function SheetModal({ visible, title, onClose, children }) {
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.modalBackdrop}>
        <View style={styles.modalSheet}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{title}</Text>
            <Pressable onPress={onClose} hitSlop={10} style={styles.modalCloseBtn}>
              <Ionicons name="close" size={20} color={COLORS.textSecondary} />
            </Pressable>
          </View>
          <ScrollView
            contentContainerStyle={styles.modalBody}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {children}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    ...SHADOW.card
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    alignSelf: 'flex-start'
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600'
  },
  button: {
    height: 48,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16
  },
  buttonInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  buttonText: {
    fontSize: 15,
    fontWeight: '700'
  },
  fieldGroup: {
    gap: 6
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    minHeight: 46
  },
  inputDisabled: {
    backgroundColor: COLORS.surfaceMuted
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: COLORS.text,
    paddingVertical: 10
  },
  helperText: {
    fontSize: 12,
    color: COLORS.textMuted
  },
  alert: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    borderWidth: 1,
    borderRadius: RADIUS.md,
    padding: 12
  },
  alertText: {
    fontSize: 13.5,
    fontWeight: '600'
  },
  alertDetail: {
    fontSize: 12.5
  },
  emptyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 28
  },
  emptyIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    textAlign: 'center'
  },
  emptySubtitle: {
    fontSize: 13.5,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginTop: 4
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'flex-end'
  },
  modalSheet: {
    backgroundColor: COLORS.bg,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    maxHeight: '88%',
    paddingBottom: 24
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.text
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center'
  },
  modalBody: {
    padding: 20,
    gap: 14
  }
});
