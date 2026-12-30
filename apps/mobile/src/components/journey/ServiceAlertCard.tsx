import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Icon as StageIcon } from '../icons';
import { useStageTheme } from '../../theme/themeContext';
import { getSmartComponentTheme } from '../../theme/smartTokens';
import { COMPONENT, COMPONENT_ICON, FONTS } from '../../theme/tokens';

export type ServiceAlertTone = 'info' | 'warning' | 'success' | 'danger';

export interface ServiceAlertCardProps {
  tone?: ServiceAlertTone;
  title?: string;
  children?: React.ReactNode;
  icon?: React.ComponentProps<typeof StageIcon>['name'];
  style?: object;
}

const ICONS: Record<ServiceAlertTone, React.ComponentProps<typeof StageIcon>['name']> = {
  info: 'shield',
  warning: 'alert-triangle',
  success: 'check',
  danger: 'alert-triangle',
};

/**
 * Shared informational / service alert card for estimate notes, location
 * warnings and data notices. Uses shared light/dark alert tokens.
 */
export const ServiceAlertCard: React.FC<ServiceAlertCardProps> = ({
  tone = 'info',
  title,
  children,
  icon,
  style,
}) => {
  const { theme } = useStageTheme();
  const component = getSmartComponentTheme(theme);
  const palette = component.alert[tone];

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: palette.bg,
          borderColor: palette.border,
        },
        style,
      ]}
      accessibilityRole="text"
    >
      <View
        style={[
          styles.iconDisc,
          { backgroundColor: theme.surfaceSolid, borderColor: palette.border },
        ]}
      >
        <StageIcon
          name={icon ?? ICONS[tone]}
          size={COMPONENT_ICON.md}
          color={palette.icon}
        />
      </View>
      <View style={styles.body}>
        {title ? (
          <Text style={[styles.title, { color: palette.fg }]}>{title}</Text>
        ) : null}
        {typeof children === 'string' ? (
          <Text style={[styles.text, { color: palette.fg }]}>{children}</Text>
        ) : (
          children
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: 14,
    borderWidth: 1,
  },
  iconDisc: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    borderWidth: StyleSheet.hairlineWidth,
  },
  body: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  title: {
    fontFamily: FONTS.extraBold,
    fontSize: 12.5,
    lineHeight: 17,
    fontWeight: '800',
  },
  text: {
    fontFamily: FONTS.medium,
    fontSize: 11.5,
    lineHeight: 16,
    fontWeight: '500',
  },
});
