const {
  withGradleProperties,
  withProjectBuildGradle,
} = require("expo/config-plugins");

const shortWorkFolders = `
subprojects { project ->
  project.plugins.withId("com.android.library") {
    project.android.externalNativeBuild.cmake.buildStagingDirectory = new File(rootDir, ".cxx/\${project.name}")
  }
}
`;

const withShortWorkFolders = (config) =>
  withProjectBuildGradle(config, (gradle) => {
    gradle.modResults.contents += shortWorkFolders;
    return gradle;
  });

const withShortFileNames = (config) =>
  withGradleProperties(config, (gradle) => {
    gradle.modResults.push({
      type: "property",
      key: "expo.android.cmakeObjectPathMax",
      value: "0",
    });
    return gradle;
  });

module.exports = (config) => withShortFileNames(withShortWorkFolders(config));
