// 图片与视频的对象存储：线上是火山引擎 TOS，本地是 SeaweedFS，都走 S3 协议。连接信息在运行时从环境变量读。
// 在 EmDash 自带的 S3 适配器上只换连接方式：它固定把桶名写在路径里，而 TOS 只认桶名在域名里的写法。
import { S3Client } from "@aws-sdk/client-s3";
import type { Storage } from "emdash";
import { S3Storage, resolveS3Config } from "emdash/storage/s3";

function connect(endpoint?: string): S3Storage {
    const config = resolveS3Config(endpoint ? { endpoint } : {});
    const { accessKeyId = "", secretAccessKey = "" } = config;
    const client = new S3Client({
        endpoint: config.endpoint,
        region: config.region,
        forcePathStyle: process.env.S3_FORCE_PATH_STYLE === "true",
        credentials: { accessKeyId, secretAccessKey },
        // SDK 默认往上传请求里加 AWS 自己的校验和，兼容 S3 的存储不一定认
        requestChecksumCalculation: "WHEN_REQUIRED",
        responseChecksumValidation: "WHEN_REQUIRED"
    });
    const storage = new S3Storage(config);
    Object.assign(storage, { client });
    return storage;
}

export function createStorage(): Storage {
    const storage = connect();
    // 服务器自己读写走内网地址；浏览器直传的地址要用公网能打开的那个来签
    const signer = connect(process.env.S3_PUBLIC_ENDPOINT);
    storage.getSignedUploadUrl = options => signer.getSignedUploadUrl(options);
    return storage;
}
