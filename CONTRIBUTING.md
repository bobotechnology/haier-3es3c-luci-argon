# Contributing

欢迎提交设备适配、字段修正、可访问性改进与界面修复。

## 提交前检查

```sh
node --check app/app.js
for file in *.sh device/*.sh; do sh -n "$file"; done
shasum -a 256 -c SHA256SUMS
```

请同时确认：

1. 不提交设备密码、令牌、IMEI、IMSI、ICCID、MAC、客户端名称或公网地址。
2. 不把静态推断当成确定事实；设备字段转换应附带运行时证据。
3. 新增写操作时保留确认步骤、失败反馈和回滚路径。
4. 不引入 CDN 或仅为界面效果增加大型运行时依赖。

设备专属差异请在 PR 中说明型号、固件版本、原始字段和脱敏后的响应结构。
