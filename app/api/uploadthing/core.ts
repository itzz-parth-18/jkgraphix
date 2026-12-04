import { createUploadthing, type FileRouter } from "uploadthing/next";
import { UploadThingError } from "uploadthing/server";
import { auth } from "@/lib/auth";

const f = createUploadthing();

export const ourFileRouter = {
  storeLogoUploader: f({
    image: { maxFileSize: "4MB", maxFileCount: 1 },
  })
    .middleware(async ({ files }) => {
      const session = await auth();
      if (!session?.user?.id || session.user.role !== "ADMIN") {
        throw new UploadThingError("Unauthorized");
      }
      if (files.length !== 1 || !["image/jpeg", "image/png", "image/webp"].includes(files[0].type)) {
        throw new UploadThingError("Upload one JPG, PNG, or WebP logo.");
      }
      return { uploadedBy: session.user.id };
    })
    .onUploadComplete(async ({ file }) => ({ fileUrl: file.ufsUrl })),
  customerPhotoUploader: f({
    image: {
      maxFileSize: "8MB",
      maxFileCount: 20,
    },
  })
    .middleware(async () => {
      const session = await auth();

      if (!session?.user?.id) {
        throw new UploadThingError("Unauthorized");
      }

      return {
        uploadedBy: session.user.id,
      };
    })
    .onUploadComplete(async ({ metadata, file }) => {
      console.log("Uploaded Cloud URL:", file.url);

      return {
        fileUrl: file.url,
      };
    }),
} satisfies FileRouter;

export type OurFileRouter = typeof ourFileRouter;