import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { Icon as StageIcon } from '../icons';
import { useStageTheme } from '../../theme/themeContext';
import { getSmartColors } from '../../theme/smartTokens';
import { COMPONENT, COMPONENT_ICON, FONTS, SHADOW } from '../../theme/tokens';

export interface StageInformationCardProps {
  title: string;
  subtitle?: string;
  landmark?: string;
  /** Leading circular tile: stage icon, index badge or code tile. */
  leading?: React.ReactNode;
  meta?: React.ReactNode;
  children?: React.ReactNode;
  saved?: boolean;
  onToggleSave?: () => void;
  onPress?: () => void;
  expanded?: boolean;
  onToggleExpand?: () => void;
  expandLabel?: string;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Reusable boarding-stage card shared by Nearby stages, the stage directory
 * and Saved stages. Bookmark uses Phosphor Fill when saved and Regular when
 * unsaved; the card surface/border/shadow maps to component tokens.
 */
export const StageInformationCard: React.FC<StageInformationCardProps> = ({
  title,
  subtitle,
  landmark,
  leading,
  meta,
  children,
  saved = false,
  onToggleSave,
  onPress,
  expanded,
  onToggleExpand,
  expandLabel,
  accessibilityLabel,
  style,
}) => {
  const { theme } = useStageTheme();
  const smart = getSmartColors(theme);

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.surfaceSolid,
          borderColor: theme.borderSubtle,
          ...SHADOW.card,
        },
        style,
      ]}
    >
      <Pressable
        onPress={onPress}
        disabled={!onPress}
        style={styles.head}
        accessibilityRole={onPress ? 'button' : undefined}
        accessibilityLabel={accessibilityLabel ?? title}
        accessibilityState={
          typeof expanded === 'boolean' ? { expanded } : undefined
        }
      >
        {leading ? <View style={styles.leading}>{leading}</View> : null}
        <View style={styles.body}>
          <Text
            style={[styles.title, { color: theme.textPrimary }]}
            numberOfLines={2}
          >
            {title}
          </Text>
          {subtitle ? (
            <Text
              style={[styles.subtitle, { color: theme.textSecondary }]}
              numberOfLines={1}
            >
              {subtitle}
            </Text>
          ) : null}
          {landmark ? (
            <Text
              style={[styles.landmark, { color: theme.textMuted }]}
              numberOfLines={1}
            >
              {landmark}
            </Text>
          ) : null}
          {meta}
        </View>
        {onToggleSave ? (
          <Pressable
            onPress={(e) => {
              e.stopPropagation?.();
              onToggleSave();
            }}
            hitSlop={10}
            style={[
              styles.saveBtn,
              {
                backgroundColor: saved
                  ? theme.accentTint
                  : theme.surfaceSolidSecondary,
                borderColor: saved ? theme.accentBorder : theme.borderSubtle,
              },
            ]}
            accessibilityRole="button"
            accessibilityLabel={
              saved ? 'Remove stage from saved' : 'Save stage'
            }
            accessibilityState={{ selected: saved }}
          >
            <StageIcon
              name="bookmark"
              size={COMPONENT_ICON.md}
              color={saved ? theme.accentPrimary : theme.textSecondary}
              weight={saved ? 'fill' : 'regular'}
            />
          </Pressable>
        ) : null}
      </Pressable>

      {children}

      {onToggleExpand ? (
        <Pressable
          onPress={onToggleExpand}
          style={styles.expandToggle}
          accessibilityRole="button"
          accessibilityLabel={
            expanded ? 'Show fewer routes' : 'Show all routes'
          }
          accessibilityState={{ expanded: Boolean(expanded) }}
        >
          <Text style={[styles.expandText, { color: smart.etaStrong }]}>
            {expandLabel ?? (expanded ? 'Hide routes' : 'View routes')}
          </Text>
          <StageIcon
            name={expanded ? 'chevron-up' : 'chevron-down'}
            size={COMPONENT_ICON.sm}
            color={smart.etaStrong}
          />
        </Pressable>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: COMPONENT.radius.card,
    borderWidth: 1,
    overflow: 'hidden',
  },
  head: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 14,
  },
  leading: {
    flexShrink: 0,
  },
  body: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  title: {
    fontFamily: FONTS.bold,
    fontSize: 15.5,
    lineHeight: 20,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  subtitle: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    lineHeight: 16,
  },
  landmark: {
    fontFamily: FONTS.regular,
    fontSize: 11.5,
    lineHeight: 16,
  },
  saveBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  expandToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 10,
  },
  expandText: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    fontWeight: '700',
  },
});
