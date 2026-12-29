import { theme, type ThemeConfig } from "antd";

export type AppThemeMode = "light" | "dark";

const sharedTheme: ThemeConfig = {
  token: {
    borderRadius: 12,
    fontSize: 13,
    fontSizeLG: 15,
    fontSizeSM: 12,
    fontFamily: '"Manrope", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    wireframe: false,
  },
  components: {
    Card: {
      borderRadiusLG: 18,
      headerHeight: 44,
      headerHeightSM: 40,
      headerFontSize: 15,
      headerFontSizeSM: 14,
      bodyPadding: 18,
      bodyPaddingSM: 14,
      headerPadding: 16,
      headerPaddingSM: 12,
    },
    Button: {
      borderRadius: 12,
      controlHeight: 38,
      controlHeightSM: 32,
      fontWeight: 600,
    },
    Input: {
      borderRadius: 12,
      controlHeight: 38,
      controlHeightSM: 32,
    },
    InputNumber: {
      borderRadius: 12,
      controlHeight: 38,
      controlHeightSM: 32,
    },
    Select: {
      borderRadius: 12,
      controlHeight: 38,
      controlHeightSM: 32,
    },
    Tag: {
      fontSize: 12,
      lineHeight: 1.2,
    },
  },
};

export function getAntdThemeConfig(mode: AppThemeMode): ThemeConfig {
  const isDark = mode === "dark";

  return {
    ...sharedTheme,
    algorithm: isDark ? theme.darkAlgorithm : theme.defaultAlgorithm,
    token: {
      ...sharedTheme.token,
      // Match the shared CSS palette while giving Ant Design literal colors for its algorithms.
      colorPrimary: isDark ? "#a5e7c6" : "#247957",
      colorInfo: isDark ? "#a9d0ff" : "#285a97",
      colorSuccess: isDark ? "#76cba1" : "#28885e",
      colorWarning: isDark ? "#e8af66" : "#aa6415",
      colorError: isDark ? "#d4919e" : "#ad6573",
      colorLink: isDark ? "#a5e7c6" : "#176348",
      colorBgBase: isDark ? "#1c2421" : "#f6f8fb",
      colorBgLayout: isDark ? "#1c2421" : "#f6f8fb",
      colorBgContainer: isDark ? "#2a352f" : "#ffffff",
      colorBgElevated: isDark ? "#313d36" : "#ffffff",
      colorFillAlter: isDark ? "#313d36" : "#edf4fa",
      colorTextBase: isDark ? "#edf2eb" : "#183536",
      colorTextSecondary: isDark ? "#bbc9bf" : "#476161",
      colorBorder: isDark ? "#586e60" : "#bdcfd8",
      colorBorderSecondary: isDark ? "#43554a" : "#dce6ec",
    },
    components: {
      ...sharedTheme.components,
      Table: {
        borderColor: isDark ? "#43554a" : "#dce6ec",
        headerBg: isDark ? "#313d36" : "#edf4fa",
        rowHoverBg: isDark ? "#25483b" : "#e1f5eb",
      },
    },
  };
}
