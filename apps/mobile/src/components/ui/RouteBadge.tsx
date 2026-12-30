import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useStageTheme } from '../../theme/themeContext';
import { FONTS } from '../../theme/tokens';

export const RouteBadge: React.FC<{ value: string; size?: number }> = ({
  value,
  size = 52,
}) => {
  const { theme } = useStageTheme();
  const fontSize = size * (value.length > 3 ? 0.28 : value.length > 2 ? 0.34 : 0.42);
  return (
    <View
      style={[
        styles.badge,
        {
          width: size,
          height: size,
          borderRadius: size * 0.32,
          backgroundColor: theme.accentPrimary,
        },
      ]}
    >
      <Text
        allowFontScaling={false}
        style={[styles.text, { color: theme.textOnAccent, fontSize }]}
      >
        {value}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  text: {
    fontFamily: FONTS.extraBold,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
});
