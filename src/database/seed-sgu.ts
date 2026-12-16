import 'dotenv/config';
import { Pool } from 'pg';

type TranslationSpec = {
  languageCode: string;
  name: string;
  shortDescription: string;
};

type NarrationSpec = {
  languageCode: string;
  title: string;
  narrationText: string;
};

type PoiSpec = {
  code: string;
  translations: TranslationSpec[];
  narrations: NarrationSpec[];
};

const LOCATION_ADDRESS = '273 An Dương Vương, Phường 3, Quận 5, TP. Hồ Chí Minh';
const LOCATION_LATITUDE = 10.759719;
const LOCATION_LONGITUDE = 106.682284;

const LOCATION_TRANSLATIONS: TranslationSpec[] = [
  {
    languageCode: 'vi',
    name: 'Trường Đại học Sài Gòn (Cơ sở chính)',
    shortDescription:
      'Tọa lạc tại khu vực trung tâm Quận 5, cơ sở chính của Trường Đại học Sài Gòn mang đậm dấu ấn giao thoa giữa kiến trúc cổ điển và không gian giáo dục hiện đại. Tiền thân là Trường Sư phạm Sài Gòn và từng là cơ sở của Trường Trung học Bác Ái (Fraternité), khuôn viên trường nổi bật với những dãy nhà mái ngói đỏ cổ kính, hành lang vòm đặc trưng và không gian rợp bóng cây xanh. Thời lượng tham quan dự kiến: khoảng 45 phút.',
  },
  {
    languageCode: 'en',
    name: 'Saigon University (Main Campus)',
    shortDescription:
      'Located in the heart of District 5, the main campus of Saigon University bears the distinctive blend of classical architecture and modern educational space. Formerly Saigon Pedagogical School and once home to Fraternité High School, the campus stands out with its venerable red-tiled roofs, signature arched corridors and lush green grounds. Estimated tour duration: about 45 minutes.',
  },
];

const POIS: PoiSpec[] = [
  {
    code: 'SGU_POI_01',
    translations: [
      {
        languageCode: 'vi',
        name: 'Cổng chính & Khu vực Tiền sảnh (Dãy A)',
        shortDescription: 'Kiến trúc & Lịch sử — Điểm khởi đầu hành trình tham quan với mặt tiền kiến trúc Đông Dương cổ điển.',
      },
      {
        languageCode: 'en',
        name: 'Main Gate & Entrance Area (Building A)',
        shortDescription: 'Architecture & History — The starting point of the tour, with a classical Indochine-style façade.',
      },
    ],
    narrations: [
      {
        languageCode: 'vi',
        title: 'Cổng chính & Khu vực Tiền sảnh (Dãy A)',
        narrationText:
          'Chào mừng bạn đến với Trường Đại học Sài Gòn. Trước mắt bạn là khu vực Dãy A – công trình mang đậm phong cách kiến trúc Pháp thuộc với hệ thống cửa lá sách, hành lang rộng thoáng và mái ngói đỏ đặc trưng. Đây là trung tâm hành chính của nhà trường, nơi lưu giữ dấu ấn chuyển mình qua nhiều thời kỳ lịch sử giáo dục miền Nam.',
      },
      {
        languageCode: 'en',
        title: 'Main Gate & Entrance Area (Building A)',
        narrationText:
          'Welcome to Saigon University. Before you is the Building A area – a structure imbued with French colonial architectural style, featuring shuttered windows, broad airy corridors and its distinctive red-tiled roof. This is the university administration centre, preserving the mark of southern Vietnamese education evolving through many historical periods.',
      },
    ],
  },
  {
    code: 'SGU_POI_02',
    translations: [
      {
        languageCode: 'vi',
        name: 'Quảng trường Sân chính & Hàng cây cổ thụ',
        shortDescription: 'Không gian sinh hoạt — Không gian mở rợp bóng mát, nơi diễn ra các sự kiện lớn của sinh viên.',
      },
      {
        languageCode: 'en',
        name: 'Main Square & Ancient Tree Row',
        shortDescription: 'Student Life Space — A shaded open space where the university’s major student events take place.',
      },
    ],
    narrations: [
      {
        languageCode: 'vi',
        title: 'Quảng trường Sân chính & Hàng cây cổ thụ',
        narrationText:
          'Khu vực sân chính được bao bọc bởi các dãy giảng đường tạo thành một không gian khép kín nhưng vô cùng thoáng đãng. Những tán cây cổ thụ hàng chục năm tuổi tại đây không chỉ điều hòa không khí mà còn là chứng nhân cho biết bao thế hệ sinh viên sư phạm và đa ngành. Đây cũng là địa điểm biểu tượng nhất trong khuôn viên trường để chụp ảnh lưu niệm.',
      },
      {
        languageCode: 'en',
        title: 'Main Square & Ancient Tree Row',
        narrationText:
          'The main square is surrounded by lecture buildings, forming an enclosed yet remarkably airy space. The decades-old ancient trees here not only cool the air but also bear witness to many generations of pedagogy and multi-disciplinary students. This is also the most iconic spot on campus for taking souvenir photos.',
      },
    ],
  },
  {
    code: 'SGU_POI_03',
    translations: [
      {
        languageCode: 'vi',
        name: 'Hành lang vòm & Dãy giảng đường B - C',
        shortDescription: 'Kiến trúc & Học thuật — Nét đẹp hoài cổ với dãy hành lang vòm dài và cầu thang đá mài.',
      },
      {
        languageCode: 'en',
        name: 'Arched Corridor & Lecture Buildings B - C',
        shortDescription: 'Architecture & Academics — Nostalgic beauty with a long arched corridor and polished stone staircases.',
      },
    ],
    narrations: [
      {
        languageCode: 'vi',
        title: 'Hành lang vòm & Dãy giảng đường B - C',
        narrationText:
          'Dãy giảng đường B và C nổi bật với các khung cửa vòm nối tiếp nhau tạo nên chiều sâu thị giác ấn tượng. Thiết kế trần cao và hành lang đón gió tự nhiên giúp các phòng học luôn mát mẻ ngay cả trong những ngày nắng nóng tại TP. Hồ Chí Minh.',
      },
      {
        languageCode: 'en',
        title: 'Arched Corridor & Lecture Buildings B - C',
        narrationText:
          'Lecture buildings B and C stand out with their consecutive arched doorways creating an impressive sense of visual depth. The high ceilings and naturally ventilated corridors keep the classrooms cool even on hot days in Ho Chi Minh City.',
      },
    ],
  },
  {
    code: 'SGU_POI_04',
    translations: [
      {
        languageCode: 'vi',
        name: 'Trung tâm Học liệu & Thư viện',
        shortDescription: 'Tiện ích học thuật — Không gian nghiên cứu yên tĩnh với hàng chục ngàn đầu sách và tài liệu số.',
      },
      {
        languageCode: 'en',
        name: 'Learning Resources Centre & Library',
        shortDescription: 'Academic Facilities — A quiet research space with tens of thousands of books and digital resources.',
      },
    ],
    narrations: [
      {
        languageCode: 'vi',
        title: 'Trung tâm Học liệu & Thư viện',
        narrationText:
          'Thư viện Trường Đại học Sài Gòn là điểm đến học thuật trọng điểm với kho tàng giáo trình, tài liệu tham khảo đa dạng từ khoa học tự nhiên, công nghệ thông tin đến khoa học xã hội. Không gian được bố trí hiện đại, hỗ trợ sinh viên tự học, nghiên cứu và làm việc nhóm hiệu quả.',
      },
      {
        languageCode: 'en',
        title: 'Learning Resources Centre & Library',
        narrationText:
          'The Saigon University Library is a key academic destination with a treasure trove of textbooks and references spanning natural sciences, information technology and social sciences. The space is modernly arranged, supporting students in self-study, research and effective group work.',
      },
    ],
  },
  {
    code: 'SGU_POI_05',
    translations: [
      {
        languageCode: 'vi',
        name: 'Hội trường lớn & Khu vực Sân thể thao',
        shortDescription: 'Văn hóa & Sự kiện — Nơi tổ chức các hội thảo khoa học quốc tế, lễ tốt nghiệp và hoạt động thể chất.',
      },
      {
        languageCode: 'en',
        name: 'Great Hall & Sports Ground',
        shortDescription: 'Culture & Events — Venue for international scientific conferences, graduation ceremonies and sports activities.',
      },
    ],
    narrations: [
      {
        languageCode: 'vi',
        title: 'Hội trường lớn & Khu vực Sân thể thao',
        narrationText:
          'Điểm dừng chân cuối cùng trong hành trình là khu vực Hội trường lớn và sân tập thể thao. Nếu Hội trường là nơi diễn ra các buổi tọa đàm chuyên sâu và lễ trao bằng tốt nghiệp trang trọng, thì khu vực sân thể thao bên cạnh lại luôn sôi động với các hoạt động rèn luyện thể chất như bóng chuyền, bóng rổ sau giờ học.',
      },
      {
        languageCode: 'en',
        title: 'Great Hall & Sports Ground',
        narrationText:
          'The final stop on the journey is the Great Hall and sports ground area. While the Great Hall hosts in-depth talks and solemn graduation ceremonies, the sports ground beside it is always lively with physical activities such as volleyball and basketball after class hours.',
      },
    ],
  },
];

const VOICE_KEYS: Record<string, string> = {
  en: '21m00Tcm4TlvDq8ikWAM',
  vi: 'pNInz6obpgDQGcFmaJgB',
};

async function seedSgu(): Promise<void> {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    host: process.env.PGHOST,
    port: process.env.PGPORT ? Number(process.env.PGPORT) : undefined,
    database: process.env.PGDATABASE,
    user: process.env.PGUSER,
    password: process.env.PGPASSWORD,
  });
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    for (const [code, name, isFallback] of [
      ['en', 'English', true],
      ['vi', 'Tiếng Việt', false],
    ] as const) {
      await client.query(
        `INSERT INTO language (language_code, language_name, is_active, is_fallback)
         VALUES ($1, $2, TRUE, $3)
         ON CONFLICT (language_code) DO UPDATE
           SET language_name = EXCLUDED.language_name, is_active = TRUE, is_fallback = EXCLUDED.is_fallback`,
        [code, name, isFallback],
      );
    }

    const voiceIdByLanguage = new Map<string, number>();
    for (const [languageCode, providerVoiceKey] of Object.entries(VOICE_KEYS)) {
      const voice = await client.query<{ voice_id: string }>(
        `INSERT INTO voice (language_code, provider_voice_key, is_available)
         VALUES ($1, $2, TRUE)
         ON CONFLICT (language_code, provider_voice_key) DO UPDATE SET is_available = TRUE
         RETURNING voice_id`,
        [languageCode, providerVoiceKey],
      );
      const voiceId = Number(voice.rows[0].voice_id);
      voiceIdByLanguage.set(languageCode, voiceId);
      await client.query(
        `INSERT INTO language_default_voice (language_code, voice_id)
         VALUES ($1, $2)
         ON CONFLICT (language_code) DO UPDATE SET voice_id = EXCLUDED.voice_id`,
        [languageCode, voiceId],
      );
    }

    const enLocationName = LOCATION_TRANSLATIONS.find((item) => item.languageCode === 'en')!.name;
    let location = await client.query<{ location_id: string }>(
      `SELECT l.location_id
       FROM location l
       JOIN location_translation t ON t.location_id = l.location_id
       WHERE t.language_code = 'en' AND t.name = $1
       LIMIT 1`,
      [enLocationName],
    );
    if (!location.rows[0]) {
      location = await client.query<{ location_id: string }>(
        `INSERT INTO location (address, latitude, longitude, is_active)
         VALUES ($1, $2, $3, TRUE)
         RETURNING location_id`,
        [LOCATION_ADDRESS, LOCATION_LATITUDE, LOCATION_LONGITUDE],
      );
    }
    const locationId = location.rows[0].location_id;
    await client.query(
      `UPDATE location SET address = $2, latitude = $3, longitude = $4, is_active = TRUE WHERE location_id = $1`,
      [locationId, LOCATION_ADDRESS, LOCATION_LATITUDE, LOCATION_LONGITUDE],
    );
    for (const translation of LOCATION_TRANSLATIONS) {
      await client.query(
        `INSERT INTO location_translation (location_id, language_code, name, short_description)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (location_id, language_code) DO UPDATE
           SET name = EXCLUDED.name, short_description = EXCLUDED.short_description`,
        [locationId, translation.languageCode, translation.name, translation.shortDescription],
      );
    }

    const admin = await client.query<{ user_id: string }>(
      `SELECT user_id FROM app_user WHERE username = 'admin' LIMIT 1`,
    );
    const adminId = admin.rows[0] ? Number(admin.rows[0].user_id) : null;

    const publicBaseUrl = (process.env.PUBLIC_VISITOR_URL ?? 'http://localhost:5173').replace(/\/$/, '');
    const seededPois: Array<{ code: string; poiId: number; qrId: number }> = [];

    for (const spec of POIS) {
      const enName = spec.translations.find((item) => item.languageCode === 'en')!.name;
      const viName = spec.translations.find((item) => item.languageCode === 'vi')!.name;
      let poi = await client.query<{ poi_id: string }>(
        `SELECT p.poi_id
         FROM poi p
         JOIN poi_translation t ON t.poi_id = p.poi_id
         WHERE p.location_id = $1 AND t.language_code = 'en' AND t.name = $2
         LIMIT 1`,
        [locationId, enName],
      );
      if (!poi.rows[0]) {
        poi = await client.query<{ poi_id: string }>(
          `SELECT p.poi_id
           FROM poi p
           JOIN poi_translation t ON t.poi_id = p.poi_id
           WHERE p.location_id = $1 AND t.language_code = 'vi' AND t.name = $2
           LIMIT 1`,
          [locationId, viName],
        );
      }
      if (!poi.rows[0]) {
        poi = await client.query<{ poi_id: string }>(
          `INSERT INTO poi (location_id, is_active) VALUES ($1, TRUE) RETURNING poi_id`,
          [locationId],
        );
      }
      const poiId = poi.rows[0].poi_id;
      await client.query(`UPDATE poi SET is_active = TRUE WHERE poi_id = $1`, [poiId]);

      for (const translation of spec.translations) {
        await client.query(
          `INSERT INTO poi_translation (poi_id, language_code, name, short_description)
           VALUES ($1, $2, $3, $4)
           ON CONFLICT (poi_id, language_code) DO UPDATE
             SET name = EXCLUDED.name, short_description = EXCLUDED.short_description`,
          [poiId, translation.languageCode, translation.name, translation.shortDescription],
        );
      }

      for (const narration of spec.narrations) {
        const voiceId = voiceIdByLanguage.get(narration.languageCode);
        if (!voiceId) throw new Error(`Missing voice for language '${narration.languageCode}'`);
        const content = await client.query<{ content_id: string }>(
          `INSERT INTO narration_content (poi_id, language_code, needs_review)
           VALUES ($1, $2, FALSE)
           ON CONFLICT (poi_id, language_code) DO UPDATE SET needs_review = FALSE
           RETURNING content_id`,
          [poiId, narration.languageCode],
        );
        const contentId = content.rows[0].content_id;

        let version = await client.query<{ version_id: string }>(
          `SELECT version_id FROM content_version
           WHERE content_id = $1 AND title = $2
           ORDER BY version_number DESC LIMIT 1`,
          [contentId, narration.title],
        );
        if (!version.rows[0]) {
          version = await client.query<{ version_id: string }>(
            `INSERT INTO content_version (content_id, version_number, title, narration_text, status, selected_voice_id)
             SELECT $1, COALESCE(MAX(version_number), 0) + 1, $2, $3, 'PUBLISHED', $4
             FROM content_version WHERE content_id = $1
             RETURNING version_id`,
            [contentId, narration.title, narration.narrationText, voiceId],
          );
        } else {
          await client.query(
            `UPDATE content_version
             SET narration_text = $3, status = 'PUBLISHED', selected_voice_id = $4
             WHERE version_id = $1 AND title = $2`,
            [version.rows[0].version_id, narration.title, narration.narrationText, voiceId],
          );
        }
        const versionId = version.rows[0].version_id;

        await client.query(
          `UPDATE content_version SET status = 'UNPUBLISHED'
           WHERE content_id = $1 AND version_id <> $2 AND status = 'PUBLISHED'`,
          [contentId, versionId],
        );

        await client.query(
          `INSERT INTO audio (version_id, source_type, voice_id, file_path, file_format, file_size, is_valid, is_outdated)
           VALUES ($1, 'TTS', $2, $3, 'mp3', 1024, TRUE, FALSE)
           ON CONFLICT (version_id) DO UPDATE
             SET source_type = EXCLUDED.source_type,
                 voice_id = EXCLUDED.voice_id,
                 file_path = EXCLUDED.file_path,
                 file_format = EXCLUDED.file_format,
                 file_size = EXCLUDED.file_size,
                 is_valid = TRUE,
                 is_outdated = FALSE`,
          [versionId, voiceId, `mock://tts/content-${versionId}.mp3`],
        );

        if (adminId !== null) {
          const history = await client.query<{ cnt: string }>(
            `SELECT COUNT(*)::text AS cnt FROM review_history WHERE version_id = $1`,
            [versionId],
          );
          if (Number(history.rows[0].cnt) === 0) {
            await client.query(
              `INSERT INTO review_history (version_id, actor_user_id, event_type, acted_at)
               VALUES ($1, $2, 'SUBMIT', now() - interval '3 days'),
                      ($1, $2, 'APPROVE', now() - interval '2 days'),
                      ($1, $2, 'PUBLISH', now() - interval '1 day')`,
              [versionId, adminId],
            );
          }
        }
      }

      const qr = await client.query<{ qr_id: string }>(
        `INSERT INTO qr_code (poi_id, target_url)
         VALUES ($1, $2)
         ON CONFLICT (poi_id) DO UPDATE SET target_url = EXCLUDED.target_url
         RETURNING qr_id`,
        [poiId, `${publicBaseUrl}/visitor?poiId=${poiId}&language=vi&source=qr`],
      );
      seededPois.push({ code: spec.code, poiId: Number(poiId), qrId: Number(qr.rows[0].qr_id) });
    }

    await client.query('COMMIT');

    console.log('Saigon University data ready.');
    console.log(`Location ID: ${locationId} - ${LOCATION_ADDRESS}`);
    for (const poi of seededPois) {
      console.log(
        `${poi.code} -> POI ID ${poi.poiId}, QR ID ${poi.qrId}: ${publicBaseUrl}/visitor?poiId=${poi.poiId}&language=vi&source=qr`,
      );
    }
    console.log('Audio rows are mock:// placeholders (same pattern as seed-demo); generate real ElevenLabs TTS or upload audio via Admin before production use.');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

seedSgu().catch((error: unknown) => {
  console.error('SGU seed failed', error);
  process.exitCode = 1;
});
