"use server";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { v4 as uuidv4 } from "uuid";

const s3 = new S3Client({
  region: "auto",
  endpoint: process.env.R2_ENDPOINT,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID!,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
  },
});

const MAX_SIZE = 1024 * 1024; // 1MB（無料枠10GBを守るための設定）

export async function uploadToR2(formData: FormData) {
  const file = formData.get("file") as File;
  if (!file || file.size === 0) return null;

  // 【絶対無料のガードレール】1MBを超えたら書き込み（Class A操作）をさせない
  if (file.size > MAX_SIZE) {
    throw new Error("ファイルサイズが1MBを超えています");
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const fileName = `${uuidv4()}-${file.name}`;

  await s3.send(new PutObjectCommand({
    Bucket: process.env.R2_BUCKET_NAME,
    Key: fileName,
    Body: buffer,
    ContentType: file.type,
  }));

  // ※ここで本来はURLを返しますが、まずは「保存成功」を確認しましょう
  return fileName;
}