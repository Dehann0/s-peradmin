/** ENİAC QR Entegrasyonu — müşteri SQL Server kurulum scripti */
export const ENIAC_QR_SQL = `USE [ENIACBILISIM]; -- ⚠️ Müşterinin veritabanı adı neyse onu yazın
GO

-- ===============================================================================
-- ADIM 1: EKSİK SÜTUNLARI DOKUNMADAN (NVARCHAR OLARAK) GÜVENLE AÇMA
-- ===============================================================================
IF COL_LENGTH('dbo.STOK', 'KT_ACIKLAMA') IS NULL ALTER TABLE dbo.STOK ADD KT_ACIKLAMA NVARCHAR(MAX);
IF COL_LENGTH('dbo.STOK', 'KT_KALORI') IS NULL ALTER TABLE dbo.STOK ADD KT_KALORI NVARCHAR(100);
IF COL_LENGTH('dbo.STOK', 'KT_HAZIRLANMA') IS NULL ALTER TABLE dbo.STOK ADD KT_HAZIRLANMA NVARCHAR(100);
IF COL_LENGTH('dbo.STOK', 'KT_RAF_NO') IS NULL ALTER TABLE dbo.STOK ADD KT_RAF_NO NVARCHAR(100);
IF COL_LENGTH('dbo.STOK', 'QRYAYINLANIR') IS NULL ALTER TABLE dbo.STOK ADD QRYAYINLANIR BIT;
IF COL_LENGTH('dbo.STOK', 'STOK_CINSI') IS NULL ALTER TABLE dbo.STOK ADD STOK_CINSI INT;
GO

-- ===============================================================================
-- ADIM 2: FAZLA KUTUCUĞU (KT_HAZIRLAMA) KURTARIP TEK KUTUYA DÜŞÜRME
-- ===============================================================================
IF COL_LENGTH('dbo.STOK', 'KT_HAZIRLAMA') IS NOT NULL
BEGIN
    EXEC sp_executesql N'
        UPDATE dbo.STOK
        SET KT_HAZIRLANMA = KT_HAZIRLAMA
        WHERE (KT_HAZIRLANMA IS NULL OR CAST(KT_HAZIRLANMA AS NVARCHAR(100)) = '''' OR CAST(KT_HAZIRLANMA AS NVARCHAR(100)) = ''0'')
          AND KT_HAZIRLAMA IS NOT NULL AND CAST(KT_HAZIRLAMA AS NVARCHAR(100)) <> '''';
    ';
    
    ALTER TABLE dbo.STOK DROP COLUMN KT_HAZIRLAMA;
END
GO

-- ===============================================================================
-- ADIM 3: SÜTUN TİPİNE DOKUNMADAN İÇERİĞİ TEMİZLEME (VARCHAR & INT %100 UYUMLU)
-- '1.050', '15 dk' gibi ifadeleri ayıklayıp temiz sayı metni yapar
-- ===============================================================================
UPDATE dbo.STOK
SET 
    KT_HAZIRLANMA = CASE 
        WHEN TRY_CAST(KT_HAZIRLANMA AS INT) IS NOT NULL 
            THEN CAST(TRY_CAST(KT_HAZIRLANMA AS INT) AS VARCHAR(50))
        WHEN TRY_CAST(REPLACE(REPLACE(REPLACE(REPLACE(CAST(KT_HAZIRLANMA AS VARCHAR(100)), 'dk', ''), 'min', ''), '.', ''), ',', '') AS INT) IS NOT NULL 
            THEN CAST(TRY_CAST(REPLACE(REPLACE(REPLACE(REPLACE(CAST(KT_HAZIRLANMA AS VARCHAR(100)), 'dk', ''), 'min', ''), '.', ''), ',', '') AS INT) AS VARCHAR(50))
        ELSE '0' 
    END,
    KT_KALORI = CASE 
        WHEN TRY_CAST(KT_KALORI AS INT) IS NOT NULL 
            THEN CAST(TRY_CAST(KT_KALORI AS INT) AS VARCHAR(50))
        WHEN TRY_CAST(REPLACE(REPLACE(REPLACE(REPLACE(CAST(KT_KALORI AS VARCHAR(100)), 'dk', ''), 'min', ''), '.', ''), ',', '') AS INT) IS NOT NULL 
            THEN CAST(TRY_CAST(REPLACE(REPLACE(REPLACE(REPLACE(CAST(KT_KALORI AS VARCHAR(100)), 'dk', ''), 'min', ''), '.', ''), ',', '') AS INT) AS VARCHAR(50))
        ELSE '0' 
    END,
    KT_RAF_NO = CASE 
        WHEN TRY_CAST(KT_RAF_NO AS INT) IS NOT NULL 
            THEN CAST(TRY_CAST(KT_RAF_NO AS INT) AS VARCHAR(50))
        WHEN TRY_CAST(REPLACE(REPLACE(REPLACE(REPLACE(CAST(KT_RAF_NO AS VARCHAR(100)), 'dk', ''), 'min', ''), '.', ''), ',', '') AS INT) IS NOT NULL 
            THEN CAST(TRY_CAST(REPLACE(REPLACE(REPLACE(REPLACE(CAST(KT_RAF_NO AS VARCHAR(100)), 'dk', ''), 'min', ''), '.', ''), ',', '') AS INT) AS VARCHAR(50))
        ELSE '0' 
    END;
GO

-- ===============================================================================
-- ADIM 4: QR YAYIN İZİNLERİ VE PORSIYON TABLO TANIMLAMALARI
-- ===============================================================================
UPDATE dbo.STOK 
SET QRYAYINLANIR = 1, STOK_CINSI = ISNULL(NULLIF(STOK_CINSI, 0), 1)
WHERE ISNULL(AKTIF, 1) = 1 AND (QRYAYINLANIR IS NULL OR QRYAYINLANIR = 0);
GO

INSERT INTO dbo.STOK (ID, KOD, AD, STOK_GRUP, QRYAYINLANIR, STOK_CINSI, AKTIF)
SELECT 
    ssb.ID,
    s.KOD + '-' + CAST(ssb.ID AS VARCHAR(20)),
    CASE 
        WHEN sb.AD IS NOT NULL AND UPPER(sb.AD) <> 'ADET' AND sb.AD <> '' 
        THEN s.AD + ' (' + UPPER(sb.AD) + ')'
        ELSE s.AD
    END,
    s.STOK_GRUP,
    ISNULL(s.QRYAYINLANIR, 1),
    ISNULL(s.STOK_CINSI, 1),
    ISNULL(s.AKTIF, 1)
FROM dbo.STOK_STOK_BIRIM ssb
INNER JOIN dbo.STOK s ON s.ID = ssb.STOK
LEFT JOIN dbo.STOK_BIRIM sb ON sb.ID = ssb.STOK_BIRIM
WHERE ssb.ID IS NOT NULL AND ssb.ID NOT IN (SELECT ID FROM dbo.STOK);
GO

-- ===============================================================================
-- ADIM 5: ANA ÜRÜN BİLGİLERİNİ PORSİYONLARA OTOMATİK EŞİTLEME
-- ===============================================================================
UPDATE sub_stok
SET 
    sub_stok.KT_ACIKLAMA = parent_stok.KT_ACIKLAMA,
    sub_stok.KT_KALORI = parent_stok.KT_KALORI,
    sub_stok.KT_HAZIRLANMA = parent_stok.KT_HAZIRLANMA,
    sub_stok.KT_RAF_NO = parent_stok.KT_RAF_NO,
    sub_stok.QRYAYINLANIR = ISNULL(parent_stok.QRYAYINLANIR, 1),
    sub_stok.STOK_CINSI = ISNULL(parent_stok.STOK_CINSI, 1)
FROM dbo.STOK sub_stok
INNER JOIN dbo.STOK_STOK_BIRIM ssb ON ssb.ID = sub_stok.ID
INNER JOIN dbo.STOK parent_stok ON parent_stok.ID = ssb.STOK;
GO

-- ===============================================================================
-- ADIM 6: FİYATSIZ ÜRÜNLERİ ELEYEN KUSURSUZ VIEW OLUŞTURMA
-- ===============================================================================
IF OBJECT_ID('dbo.vw_ObsidiyenProducts', 'V') IS NOT NULL
    DROP VIEW dbo.vw_ObsidiyenProducts;
GO

CREATE VIEW dbo.vw_ObsidiyenProducts AS
SELECT 
    ISNULL(ssb.ID, s.ID) AS ID, 
    s.KOD,
    CASE 
        WHEN sb.AD IS NOT NULL AND UPPER(sb.AD) <> 'ADET' AND sb.AD <> '' 
        THEN s.AD + ' (' + UPPER(sb.AD) + ')'
        ELSE s.AD
    END AS AD,
    ISNULL((
        SELECT TOP 1 f.FIYAT 
        FROM dbo.STOK_VARSAYILAN_FIYAT f 
        WHERE f.STOK_STOK_BIRIM = ssb.ID
    ), 0) AS FIYAT,
    (
        SELECT TOP 1 r.RESIM 
        FROM dbo.RESIM r 
        WHERE r.ID = s.ID
    ) AS RESIM
FROM dbo.STOK s
LEFT JOIN dbo.STOK_STOK_BIRIM ssb ON ssb.STOK = s.ID
LEFT JOIN dbo.STOK_BIRIM sb ON sb.ID = ssb.STOK_BIRIM
WHERE ISNULL((
    SELECT TOP 1 f.FIYAT 
    FROM dbo.STOK_VARSAYILAN_FIYAT f 
    WHERE f.STOK_STOK_BIRIM = ssb.ID
), 0) > 0;
GO`;

export const ENTEGRASYON_ZIP_URL = "/ENIAC-QR-ENTEGRASYONU.zip";
