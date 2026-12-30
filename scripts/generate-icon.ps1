$csharp = @"
using System;
using System.IO;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Collections.Generic;

public class IconBuilder {
    public static Bitmap CreateBitmap(int size) {
        Bitmap bmp = new Bitmap(size, size, PixelFormat.Format32bppArgb);
        using (Graphics g = Graphics.FromImage(bmp)) {
            g.SmoothingMode = SmoothingMode.AntiAlias;
            g.InterpolationMode = InterpolationMode.HighQualityBicubic;
            g.PixelOffsetMode = PixelOffsetMode.HighQuality;
            g.Clear(Color.Transparent);

            float s = size / 256.0f;

            // Background squircle
            float pad = 12 * s;
            float rectSize = size - (2 * pad);
            float rad = 46 * s;
            float d = rad * 2;

            using (GraphicsPath path = new GraphicsPath()) {
                path.AddArc(pad, pad, d, d, 180, 90);
                path.AddArc(pad + rectSize - d, pad, d, d, 270, 90);
                path.AddArc(pad + rectSize - d, pad + rectSize - d, d, d, 0, 90);
                path.AddArc(pad, pad + rectSize - d, d, d, 90, 90);
                path.CloseFigure();

                // Gradient background
                using (LinearGradientBrush bgBrush = new LinearGradientBrush(
                    new PointF(0, 0),
                    new PointF(size, size),
                    Color.FromArgb(255, 15, 23, 42),
                    Color.FromArgb(255, 9, 14, 23))) {
                    g.FillPath(bgBrush, path);
                }

                // Glowing border
                using (LinearGradientBrush borderBrush = new LinearGradientBrush(
                    new PointF(0, 0),
                    new PointF(size, size),
                    Color.FromArgb(220, 56, 189, 248),
                    Color.FromArgb(220, 99, 102, 241))) {
                    using (Pen borderPen = new Pen(borderBrush, Math.Max(2f, 5.5f * s))) {
                        g.DrawPath(borderPen, path);
                    }
                }
            }

            // Stylized Droplet
            using (GraphicsPath dropPath = new GraphicsPath()) {
                float topX = 128f * s;
                float topY = 46f * s;
                dropPath.AddBezier(topX, topY, 190f * s, 115f * s, 185f * s, 190f * s, topX, 190f * s);
                dropPath.AddBezier(topX, 190f * s, 71f * s, 190f * s, 66f * s, 115f * s, topX, topY);
                dropPath.CloseFigure();

                using (LinearGradientBrush dropBrush = new LinearGradientBrush(
                    new PointF(topX, topY),
                    new PointF(topX, 190f * s),
                    Color.FromArgb(255, 56, 189, 248),
                    Color.FromArgb(255, 37, 99, 235))) {
                    g.FillPath(dropBrush, dropPath);
                }
            }

            // CC Monogram
            using (Font font = new Font(FontFamily.GenericSansSerif, 42f * s, FontStyle.Bold)) {
                using (Brush textBrush = new SolidBrush(Color.White)) {
                    using (StringFormat sf = new StringFormat {
                        Alignment = StringAlignment.Center,
                        LineAlignment = StringAlignment.Center
                    }) {
                        g.DrawString("CC", font, textBrush, new RectangleF(0, 106f * s, 256f * s, 60f * s), sf);
                    }
                }
            }

            // Sparkle
            using (Pen sparklePen = new Pen(Color.FromArgb(240, 244, 114, 182), Math.Max(1.5f, 3f * s))) {
                g.DrawLine(sparklePen, 188f * s, 54f * s, 188f * s, 74f * s);
                g.DrawLine(sparklePen, 178f * s, 64f * s, 198f * s, 64f * s);
            }
        }
        return bmp;
    }

    public static void GenerateIcons(string pngPath, string icoPath) {
        // 512x512 PNG
        using (Bitmap bmp512 = CreateBitmap(512)) {
            bmp512.Save(pngPath, ImageFormat.Png);
        }

        // ICO with 256, 128, 64, 48, 32, 16
        int[] sizes = new int[] { 256, 128, 64, 48, 32, 16 };
        List<byte[]> pngs = new List<byte[]>();

        foreach (int sz in sizes) {
            using (Bitmap b = CreateBitmap(sz)) {
                using (MemoryStream ms = new MemoryStream()) {
                    b.Save(ms, ImageFormat.Png);
                    pngs.Add(ms.ToArray());
                }
            }
        }

        using (FileStream fs = new FileStream(icoPath, FileMode.Create)) {
            using (BinaryWriter bw = new BinaryWriter(fs)) {
                bw.Write((ushort)0); // reserved
                bw.Write((ushort)1); // type = ICO
                bw.Write((ushort)sizes.Length);

                int offset = 6 + (16 * sizes.Length);

                for (int i = 0; i < sizes.Length; i++) {
                    int sz = sizes[i];
                    byte[] data = pngs[i];

                    bw.Write((byte)(sz >= 256 ? 0 : sz)); // width
                    bw.Write((byte)(sz >= 256 ? 0 : sz)); // height
                    bw.Write((byte)0); // color count
                    bw.Write((byte)0); // reserved
                    bw.Write((ushort)1); // planes
                    bw.Write((ushort)32); // bpp
                    bw.Write((uint)data.Length); // size
                    bw.Write((uint)offset); // offset

                    offset += data.Length;
                }

                foreach (byte[] data in pngs) {
                    bw.Write(data);
                }
                bw.Flush();
            }
        }
    }
}
"@

Add-Type -TypeDefinition $csharp -ReferencedAssemblies System.Drawing
[IconBuilder]::GenerateIcons("build/icon.png", "build/icon.ico")
Write-Output "Successfully built icons in build/"
