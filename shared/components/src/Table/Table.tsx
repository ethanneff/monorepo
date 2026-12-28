import { Text } from '../Text/Text';
import { getFont } from '../Theme/fonts';
import { useTheme } from '../Theme/useTheme';
import { View } from '../View/View';

type TableProperties = {
  readonly headers: string[];
  readonly rows: string[][];
};

export const Table = ({ headers, rows }: TableProperties) => {
  const { colors, spacing } = useTheme();

  return (
    <View
      borderColor={colors.border}
      borderWidth={1}
    >
      <View flexDirection="row">
        {headers.map((header, index) => (
          <View
            borderBottomColor={colors.border}
            borderBottomWidth={1}
            borderRightColor={colors.border}
            borderRightWidth={index < headers.length - 1 ? 1 : 0}
            flex={1}
            flexDirection="row"
            key={header}
          >
            <View padding={spacing.$4}>
              <Text
                style={getFont('body', 'bold')}
                title={header}
              />
            </View>
          </View>
        ))}
      </View>
      {rows.map((row, rowIndex) => (
        <View
          backgroundColor={rowIndex % 2 === 0 ? colors.muted : undefined}
          borderBottomColor={colors.border}
          borderBottomWidth={rowIndex < rows.length - 1 ? 1 : 0}
          flexDirection="row"
          key={row.join(',')}
        >
          {row.map((cell, cellIndex) => (
            <View
              borderRightColor={colors.border}
              borderRightWidth={cellIndex < headers.length - 1 ? 1 : 0}
              flex={1}
              key={cell}
            >
              <View padding={spacing.$4}>
                <Text
                  color="primary"
                  title={cell}
                />
              </View>
            </View>
          ))}
        </View>
      ))}
    </View>
  );
};
