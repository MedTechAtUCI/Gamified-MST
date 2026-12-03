import defaultAppConfig from "./default";
import noDataAppConfig from "./no-data";
import noSurveyAppConfig from "./no-survey";
import AppConfig from "./types";

const configs: Record<string, AppConfig> = {
  default: defaultAppConfig,
  noData: noDataAppConfig,
  noSurvey: noSurveyAppConfig,
};

const config: AppConfig =
  configs[process.env.NEXT_PUBLIC_APP_CONFIG || "default"];

export default config;
