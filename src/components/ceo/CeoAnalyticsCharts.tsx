import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { CARTOON_COLORS, CARTOON_FONTS } from '../cartoon/CartoonUI';

export interface BarChartDatum {
  label: string;
  value: number;
  subLabel?: string;
}

interface CartoonVerticalBarChartProps {
  data: BarChartDatum[];
  barColor?: string;
  peakColor?: string;
  height?: number;
}

export const CartoonVerticalBarChart: React.FC<CartoonVerticalBarChartProps> = ({
  data,
  barColor = CARTOON_COLORS.cyan,
  peakColor = CARTOON_COLORS.yellow,
  height = 112,
}) => {
  const maxVal = Math.max(...data.map((d) => d.value), 1);

  return (
    <View style={styles.vChartRow}>
      {data.map((item) => {
        const isPeak = item.value > 0 && item.value === maxVal;
        const fillHeight =
          item.value <= 0
            ? 8
            : Math.max(14, Math.round((item.value / maxVal) * height));

        return (
          <View key={item.label} style={styles.vBarCol}>
            <Text style={styles.vValueText} numberOfLines={1}>
              {item.value}
            </Text>
            <View style={[styles.vTrack, { height }]}>
              <View
                style={[
                  styles.vFill,
                  {
                    height: fillHeight,
                    backgroundColor: isPeak ? peakColor : barColor,
                  },
                ]}
              />
            </View>
            <Text style={styles.vLabelText} numberOfLines={1}>
              {item.label}
            </Text>
            {item.subLabel ? (
              <Text style={styles.vSubLabelText} numberOfLines={1}>
                {item.subLabel}
              </Text>
            ) : null}
          </View>
        );
      })}
    </View>
  );
};

export interface HorizontalMeterDatum {
  label: string;
  value: number;
  color: string;
  suffix?: string;
}

interface CartoonHorizontalMeterListProps {
  items: HorizontalMeterDatum[];
}

export const CartoonHorizontalMeterList: React.FC<
  CartoonHorizontalMeterListProps
> = ({ items }) => {
  const total = items.reduce((acc, item) => acc + item.value, 0);
  const maxVal = Math.max(...items.map((i) => i.value), 1);

  return (
    <View style={styles.hList}>
      {items.map((item) => {
        const widthPct =
          item.value <= 0
            ? 4
            : Math.max(8, Math.round((item.value / maxVal) * 100));
        const sharePct =
          total > 0 ? Math.round((item.value / total) * 100) : 0;

        return (
          <View key={item.label} style={styles.hRow}>
            <View style={styles.hTopRow}>
              <Text style={styles.hLabel}>{item.label}</Text>
              <Text style={styles.hValue}>
                {item.value}
                {item.suffix ? ` ${item.suffix}` : ''} ({sharePct}%)
              </Text>
            </View>
            <View style={styles.hTrack}>
              <View
                style={[
                  styles.hFill,
                  {
                    width: `${widthPct}%`,
                    backgroundColor: item.color,
                  },
                ]}
              />
            </View>
          </View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  vChartRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 6,
    paddingTop: 4,
  },
  vBarCol: {
    flex: 1,
    alignItems: 'center',
  },
  vValueText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 10.5,
    color: '#0F172A',
    marginBottom: 4,
  },
  vTrack: {
    width: '100%',
    maxWidth: 32,
    backgroundColor: '#F1F5F9',
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#000000',
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  vFill: {
    width: '100%',
    borderTopWidth: 2,
    borderTopColor: '#000000',
  },
  vLabelText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 10,
    color: '#000000',
    marginTop: 5,
  },
  vSubLabelText: {
    ...CARTOON_FONTS.bold,
    fontSize: 9,
    color: '#16A34A',
    marginTop: 1,
  },
  hList: {
    gap: 10,
  },
  hRow: {
    gap: 4,
  },
  hTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  hLabel: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 12.5,
    color: '#000000',
  },
  hValue: {
    ...CARTOON_FONTS.bold,
    fontSize: 12,
    color: '#334155',
  },
  hTrack: {
    width: '100%',
    height: 14,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    borderWidth: 2,
    borderColor: '#000000',
    overflow: 'hidden',
  },
  hFill: {
    height: '100%',
    borderRightWidth: 2,
    borderRightColor: '#000000',
  },
});
