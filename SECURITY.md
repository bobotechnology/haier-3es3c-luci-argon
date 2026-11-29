# Security Policy

## Reporting

请通过 GitHub Security Advisory 私下报告安全问题。不要在公开 Issue 中提交：

- 管理密码、会话令牌或 API 密钥
- IMEI、IMSI、ICCID、MAC 或公网地址
- 未脱敏的配置、日志、抓包或完整固件

报告中请提供受影响版本、复现步骤、预期结果和脱敏后的运行时证据。

## Deployment scope

本项目面向可信局域网中的设备管理页面，不应直接暴露到公网。安装器使用可回滚的 bind mount；开机钩子为可选功能，不会刷写原厂 rootfs。
