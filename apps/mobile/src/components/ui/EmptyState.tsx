import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Icon as StageIcon } from '../icons';
import { useStageTheme } from '../../theme/themeContext';
import { FONTS } from '../../theme/tokens';
import { Button } from './Button';

interface EmptyStateProps {
  icon: React.ComponentProps<typeof StageIcon>['name'];
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}) => {
  const { theme } = useStageTheme();
  return (
    <View
      style={[
        styles.wrap,
        { backgroundColor: theme.surfaceSolid, borderColor: theme.borderSubtle },
      ]}
    >
      <View style={[styles.iconWrap, { backgroundColor: theme.accentTint }]}>
        <StageIcon name={icon} size={24} color={theme.accentPrimary} />
      </View>
      <Text style={[styles.title, { color: theme.textPrimary }]}>{title}</Text>
      <Text style={[styles.desc, { color: theme.textSecondary }]}>
        {description}
      </Text>
      {actionLabel && onAction ? (
        <Button
          label={actionLabel}
          onPress={onAction}
          variant="secondary"
          style={{ marginTop: 6, alignSelf: 'stretch' }}
        />
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    gap: 8,
    padding: 26,
    borderRadius: 22,
    borderWidth: 1,
  },
  iconWrap: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  title: {
    fontFamily: FONTS.bold,
    fontSize: 16,
    fontWeight: '700',
  },
  desc: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    maxWidth: 280,
  },
});
