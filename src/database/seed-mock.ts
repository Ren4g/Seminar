import 'dotenv/config';
import { Pool } from 'pg';
import * as bcrypt from 'bcrypt';

async function seedMock(): Promise<void> {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    host: process.env.PGHOST,
    port: process.env.PGPORT ? Number(process.env.PGPORT) : undefined,
    database: process.env.PGDATABASE,
    user: process.env.PGUSER,
    password: process.env.PGPASSWORD,
  });

  const passwordHash = await bcrypt.hash(process.env.DEMO_ADMIN_PASSWORD ?? 'Admin123!', 12);
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // 1. Roles
    await client.query(
      `INSERT INTO role (role_name) VALUES ('ADMIN'), ('CONTENT_MANAGER')
       ON CONFLICT (role_name) DO NOTHING`,
    );
    const rolesRes = await client.query<{ role_id: number; role_name: string }>(
      `SELECT role_id, role_name FROM role`,
    );
    const roleMap = new Map(rolesRes.rows.map((r) => [r.role_name, Number(r.role_id)]));
    const adminRoleId = roleMap.get('ADMIN')!;
    const cmRoleId = roleMap.get('CONTENT_MANAGER')!;

    // 2. Users (Admin + Content Managers + Locked + Inactive)
    const usersInput = [
      { username: 'admin', email: 'admin@audio-guide.local', roleId: adminRoleId, isActive: true, failed: 0, lockMins: 0 },
      { username: 'admin_linh', email: 'linh.admin@audio-guide.local', roleId: adminRoleId, isActive: true, failed: 0, lockMins: 0 },
      { username: 'cm_hanoi', email: 'hanoi.cm@audio-guide.local', roleId: cmRoleId, isActive: true, failed: 0, lockMins: 0 },
      { username: 'cm_hue', email: 'hue.cm@audio-guide.local', roleId: cmRoleId, isActive: true, failed: 0, lockMins: 0 },
      { username: 'cm_saigon', email: 'saigon.cm@audio-guide.local', roleId: cmRoleId, isActive: true, failed: 0, lockMins: 0 },
      { username: 'cm_locked', email: 'locked.cm@audio-guide.local', roleId: cmRoleId, isActive: true, failed: 5, lockMins: 15 },
      { username: 'cm_inactive', email: 'inactive.cm@audio-guide.local', roleId: cmRoleId, isActive: false, failed: 0, lockMins: 0 },
    ];

    const userIds = new Map<string, number>();
    for (const u of usersInput) {
      const res = await client.query<{ user_id: string }>(
        `INSERT INTO app_user (role_id, username, email, password_hash, is_active, failed_login_count, locked_until, last_login_at)
         VALUES ($1, $2, $3, $4, $5, $6, CASE WHEN $7 > 0 THEN now() + ($7 || ' minutes')::interval ELSE NULL END, now() - interval '1 day')
         ON CONFLICT (username) DO UPDATE
           SET role_id = EXCLUDED.role_id,
               email = EXCLUDED.email,
               password_hash = EXCLUDED.password_hash,
               is_active = EXCLUDED.is_active,
               failed_login_count = EXCLUDED.failed_login_count,
               locked_until = EXCLUDED.locked_until
         RETURNING user_id`,
        [u.roleId, u.username, u.email, passwordHash, u.isActive, u.failed, u.lockMins],
      );
      userIds.set(u.username, Number(res.rows[0].user_id));
    }

    // 3. Languages (Đầy đủ 10 ngôn ngữ khớp với PRESET_LANGUAGES & VISITOR_COPY)
    const languagesInput = [
      { code: 'en', name: 'English', isActive: true, isFallback: true },
      { code: 'vi', name: 'Tiếng Việt', isActive: true, isFallback: false },
      { code: 'ja', name: '日本語 (Japanese)', isActive: true, isFallback: false },
      { code: 'ko', name: '한국어 (Korean)', isActive: true, isFallback: false },
      { code: 'zh', name: '中文 (Chinese)', isActive: true, isFallback: false },
      { code: 'fr', name: 'Français (French)', isActive: true, isFallback: false },
      { code: 'es', name: 'Español (Spanish)', isActive: true, isFallback: false },
      { code: 'de', name: 'Deutsch (German)', isActive: true, isFallback: false },
      { code: 'ru', name: 'Русский (Russian)', isActive: true, isFallback: false },
      { code: 'th', name: 'ไทย (Thai)', isActive: true, isFallback: false },
    ];
    for (const l of languagesInput) {
      await client.query(
        `INSERT INTO language (language_code, language_name, is_active, is_fallback)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (language_code) DO UPDATE
           SET language_name = EXCLUDED.language_name,
               is_active = EXCLUDED.is_active`,
        [l.code, l.name, l.isActive, l.isFallback],
      );
    }

    // 4. Voices & Default Voices
    const voicesInput = [
      { code: 'en', key: '21m00Tcm4TlvDq8ikWAM' },
      { code: 'en', key: 'EXAVITQu4vr4xnSDxMaL' },
      { code: 'vi', key: 'pNInz6obpgDQGcFmaJgB' },
      { code: 'vi', key: 'ErXwobaYiN019PkySvjV' },
      { code: 'ja', key: 'MF3mGyEYCl7XYWbV9V6O' },
      { code: 'ko', key: 'TxGEqnHWrfWFTfGW9XjX' },
      { code: 'zh', key: 'ErXwobaYiN019PkySvjV' },
      { code: 'fr', key: 'AZnzlk1XvdvUeBnXmlld' },
      { code: 'es', key: 'ErXwobaYiN019PkySvjV' },
      { code: 'de', key: 'VR6AewLTigWG4xSOukaG' },
      { code: 'ru', key: 'ErXwobaYiN019PkySvjV' },
      { code: 'th', key: 'ErXwobaYiN019PkySvjV' },
    ];
    const voiceIdByLang = new Map<string, number>();
    for (const v of voicesInput) {
      const res = await client.query<{ voice_id: string }>(
        `INSERT INTO voice (language_code, provider_voice_key, is_available)
         VALUES ($1, $2, TRUE)
         ON CONFLICT (language_code, provider_voice_key) DO UPDATE SET is_available = TRUE
         RETURNING voice_id`,
        [v.code, v.key],
      );
      if (!voiceIdByLang.has(v.code)) {
        voiceIdByLang.set(v.code, Number(res.rows[0].voice_id));
      }
    }
    for (const [code, voiceId] of voiceIdByLang.entries()) {
      await client.query(
        `INSERT INTO language_default_voice (language_code, voice_id)
         VALUES ($1, $2)
         ON CONFLICT (language_code) DO UPDATE SET voice_id = EXCLUDED.voice_id`,
        [code, voiceId],
      );
    }

    // 5. Locations (6 locations)
    const locationsData = [
      {
        key: 'hoang_thanh',
        address: '19C Hoàng Diệu, Quán Thánh, Ba Đình, Hà Nội',
        lat: 21.0345,
        lng: 105.8415,
        isActive: true,
        translations: [
          { code: 'en', name: 'Imperial Citadel', desc: 'Historic royal citadel in central Hanoi' },
          { code: 'vi', name: 'Hoàng Thành Thăng Long', desc: 'Di sản văn hóa thế giới giữa lòng Hà Nội' },
          { code: 'ja', name: 'タンロン皇城', desc: 'ハノイ中心部にある世界遺産の皇城跡' },
          { code: 'fr', name: 'Cité impériale de Thang Long', desc: 'Site du patrimoine mondial au cœur de Hanoï' },
        ],
        pois: [
          {
            key: 'eastern_gate',
            isActive: true,
            translations: [
              { code: 'en', name: 'Eastern Gate', desc: 'The eastern entrance of the citadel' },
              { code: 'vi', name: 'Cổng thành phía Đông', desc: 'Lối vào lịch sử phía Đông kinh thành' },
              { code: 'ja', name: '東門', desc: '皇城の東側の入り口' },
              { code: 'fr', name: 'Porte Est', desc: 'Entrée orientale de la citadelle' },
            ],
          },
          {
            key: 'doan_mon',
            isActive: true,
            translations: [
              { code: 'en', name: 'Doan Mon Gate', desc: 'Main southern gate leading to the Forbidden City' },
              { code: 'vi', name: 'Đoan Môn', desc: 'Cổng chính dẫn vào Cấm Thành thời Lê - Nguyễn' },
              { code: 'ja', name: '端門', desc: '禁城へ続く正南門' },
              { code: 'fr', name: 'Porte Doan Mon', desc: 'Porte principale menant à la Cité interdite' },
            ],
          },
          {
            key: 'kinh_thien',
            isActive: true,
            translations: [
              { code: 'en', name: 'Kinh Thien Palace Foundation', desc: 'Ceremonial heart of the ancient capital' },
              { code: 'vi', name: 'Nền Điện Kính Thiên', desc: 'Trung tâm nghi lễ triều đình xưa với thềm rồng đá' },
              { code: 'ja', name: '敬天殿跡', desc: '龍の石段が残る王宮の中心' },
            ],
          },
        ],
      },
      {
        key: 'van_mieu',
        address: '58 Quốc Tử Giám, Văn Miếu, Đống Đa, Hà Nội',
        lat: 21.0285,
        lng: 105.8358,
        isActive: true,
        translations: [
          { code: 'en', name: 'Temple of Literature', desc: 'Vietnam’s first national university built in 1070' },
          { code: 'vi', name: 'Văn Miếu - Quốc Tử Giám', desc: 'Trường đại học đầu tiên của Việt Nam' },
          { code: 'ja', name: '文廟・国子監', desc: '1070年創建のベトナム最古の大学' },
        ],
        pois: [
          {
            key: 'khue_van_cac',
            isActive: true,
            translations: [
              { code: 'en', name: 'Khue Van Cac Pavilion', desc: 'Iconic architectural symbol of Hanoi' },
              { code: 'vi', name: 'Khuê Văn Các', desc: 'Biểu tượng kiến trúc văn hiến của Thủ đô' },
              { code: 'ja', name: '奎文閣', desc: 'ハノイの象徴的な木造楼閣' },
            ],
          },
          {
            key: 'bia_tien_si',
            isActive: true,
            translations: [
              { code: 'en', name: 'Doctors’ Stelae Garden', desc: '82 stone stelae resting on stone turtles' },
              { code: 'vi', name: 'Vườn Bia Tiến Sĩ', desc: '82 tấm bia đá khắc tên các bậc hiền tài' },
            ],
          },
          {
            key: 'dai_thanh',
            isActive: true,
            translations: [
              { code: 'en', name: 'Great House of Ceremonies', desc: 'Sanctuary honoring Confucius and great scholars' },
              { code: 'vi', name: 'Điện Đại Thành', desc: 'Không gian thờ Khổng Tử và các bậc tiên hiền' },
            ],
          },
        ],
      },
      {
        key: 'dai_noi_hue',
        address: 'Đường 23 Tháng 8, Thuận Hòa, TP. Huế',
        lat: 16.4698,
        lng: 107.5779,
        isActive: true,
        translations: [
          { code: 'en', name: 'Hue Imperial City', desc: 'Seat of the Nguyen Dynasty emperors' },
          { code: 'vi', name: 'Đại Nội Huế', desc: 'Quần thể di tích cố đô triều Nguyễn' },
          { code: 'fr', name: 'Cité impériale de Hué', desc: 'Ancienne capitale de la dynastie Nguyen' },
        ],
        pois: [
          {
            key: 'ngo_mon',
            isActive: true,
            translations: [
              { code: 'en', name: 'Meridian Gate (Ngo Mon)', desc: 'Grand main entrance to the Hue Imperial City' },
              { code: 'vi', name: 'Ngọ Môn Huế', desc: 'Cổng chính uy nghi phía Nam Hoàng Thành Huế' },
            ],
          },
          {
            key: 'thai_hoa',
            isActive: true,
            translations: [
              { code: 'en', name: 'Thai Hoa Palace', desc: 'Throne hall for royal court ceremonies' },
              { code: 'vi', name: 'Điện Thái Hòa', desc: 'Nơi diễn ra các buổi đại triều của triều Nguyễn' },
            ],
          },
          {
            key: 'duyet_thi_duong',
            isActive: true,
            translations: [
              { code: 'en', name: 'Duyet Thi Duong Theatre', desc: 'Oldest surviving royal theatre in Vietnam' },
              { code: 'vi', name: 'Duyệt Thị Đường', desc: 'Nhà hát cổ nhất còn tồn tại ở Việt Nam' },
            ],
          },
        ],
      },
      {
        key: 'hoi_an',
        address: 'Phường Minh An, TP. Hội An, Quảng Nam',
        lat: 15.8775,
        lng: 108.3264,
        isActive: true,
        translations: [
          { code: 'en', name: 'Hoi An Ancient Town', desc: 'Well-preserved Southeast Asian trading port' },
          { code: 'vi', name: 'Phố cổ Hội An', desc: 'Đô thị thương cảng cổ bên sông Thu Bồn' },
        ],
        pois: [
          {
            key: 'chua_cau',
            isActive: true,
            translations: [
              { code: 'en', name: 'Japanese Covered Bridge', desc: '16th-century bridge linking two historic quarters' },
              { code: 'vi', name: 'Chùa Cầu Hội An', desc: 'Cây cầu mái ngói biểu tượng giao thoa văn hóa' },
            ],
          },
          {
            key: 'tan_ky',
            isActive: true,
            translations: [
              { code: 'en', name: 'Tan Ky Old House', desc: '200-year-old merchant residence' },
              { code: 'vi', name: 'Nhà cổ Tấn Ký', desc: 'Ngôi nhà cổ hơn 200 năm tuổi của thương nhân' },
            ],
          },
        ],
      },
      {
        key: 'dinh_doc_lap',
        address: '135 Nam Kỳ Khởi Nghĩa, Quận 1, TP. Hồ Chí Minh',
        lat: 10.777,
        lng: 106.6953,
        isActive: true,
        translations: [
          { code: 'en', name: 'Independence Palace', desc: 'Historic landmark of modern Vietnamese history' },
          { code: 'vi', name: 'Dinh Độc Lập', desc: 'Di tích lịch sử quốc gia đặc biệt tại TP.HCM' },
        ],
        pois: [
          {
            key: 'phong_khanh_tiet',
            isActive: true,
            translations: [
              { code: 'en', name: 'Grand Banquet Hall', desc: 'Ceremonial hall for state receptions' },
              { code: 'vi', name: 'Phòng Khánh Tiết', desc: 'Nơi tổ chức các buổi lễ tiếp đón ngoại giao' },
            ],
          },
          {
            key: 'ham_truyen_tin',
            isActive: true,
            translations: [
              { code: 'en', name: 'Command Bunker', desc: 'Underground communications and operations center' },
              { code: 'vi', name: 'Hầm chỉ huy và truyền tin', desc: 'Khu vực tác chiến ngầm dưới lòng dinh' },
            ],
          },
        ],
      },
      {
        key: 'bao_tang_tphcm',
        address: '28 Võ Văn Tần, Quận 3, TP. Hồ Chí Minh',
        lat: 10.7795,
        lng: 106.6921,
        isActive: false,
        translations: [
          { code: 'en', name: 'War Remnants Museum (Draft)', desc: 'Inactive test location for admin filtering' },
          { code: 'vi', name: 'Bảo tàng Chứng tích (Tạm tắt)', desc: 'Địa điểm tạm ngưng hoạt động để kiểm thử lọc' },
        ],
        pois: [
          {
            key: 'san_trung_bay',
            isActive: false,
            translations: [
              { code: 'en', name: 'Outdoor Exhibition Yard', desc: 'Inactive POI for test coverage' },
              { code: 'vi', name: 'Sân trưng bày ngoài trời', desc: 'POI đang tạm tắt để test trạng thái' },
            ],
          },
        ],
      },
    ];

    const locationIdByKey = new Map<string, number>();
    const poiMetaList: { key: string; poiId: number; locationId: number; viName: string; enName: string; isActive: boolean }[] = [];

    for (const loc of locationsData) {
      const enName = loc.translations.find((t) => t.code === 'en')!.name;
      let existingLoc = await client.query<{ location_id: string }>(
        `SELECT l.location_id FROM location l
         JOIN location_translation lt ON lt.location_id = l.location_id
         WHERE lt.language_code = 'en' AND lt.name = $1 LIMIT 1`,
        [enName],
      );
      let locId: number;
      if (existingLoc.rows[0]) {
        locId = Number(existingLoc.rows[0].location_id);
        await client.query(
          `UPDATE location SET address = $2, latitude = $3, longitude = $4, is_active = $5 WHERE location_id = $1`,
          [locId, loc.address, loc.lat, loc.lng, loc.isActive],
        );
      } else {
        const ins = await client.query<{ location_id: string }>(
          `INSERT INTO location (address, latitude, longitude, is_active) VALUES ($1, $2, $3, $4) RETURNING location_id`,
          [loc.address, loc.lat, loc.lng, loc.isActive],
        );
        locId = Number(ins.rows[0].location_id);
      }
      locationIdByKey.set(loc.key, locId);

      for (const tr of loc.translations) {
        await client.query(
          `INSERT INTO location_translation (location_id, language_code, name, short_description)
           VALUES ($1, $2, $3, $4)
           ON CONFLICT (location_id, language_code) DO UPDATE
             SET name = EXCLUDED.name, short_description = EXCLUDED.short_description`,
          [locId, tr.code, tr.name, tr.desc],
        );
      }

      for (const p of loc.pois) {
        const pEnName = p.translations.find((t) => t.code === 'en')!.name;
        const pViName = p.translations.find((t) => t.code === 'vi')!.name;
        const existingPoi = await client.query<{ poi_id: string }>(
          `SELECT p.poi_id FROM poi p
           JOIN poi_translation pt ON pt.poi_id = p.poi_id
           WHERE p.location_id = $1 AND pt.language_code = 'en' AND pt.name = $2 LIMIT 1`,
          [locId, pEnName],
        );
        let poiId: number;
        if (existingPoi.rows[0]) {
          poiId = Number(existingPoi.rows[0].poi_id);
          await client.query(`UPDATE poi SET is_active = $2 WHERE poi_id = $1`, [poiId, p.isActive]);
        } else {
          const insPoi = await client.query<{ poi_id: string }>(
            `INSERT INTO poi (location_id, is_active) VALUES ($1, $2) RETURNING poi_id`,
            [locId, p.isActive],
          );
          poiId = Number(insPoi.rows[0].poi_id);
        }

        for (const tr of p.translations) {
          await client.query(
            `INSERT INTO poi_translation (poi_id, language_code, name, short_description)
             VALUES ($1, $2, $3, $4)
             ON CONFLICT (poi_id, language_code) DO UPDATE
               SET name = EXCLUDED.name, short_description = EXCLUDED.short_description`,
            [poiId, tr.code, tr.name, tr.desc],
          );
        }

        poiMetaList.push({
          key: p.key,
          poiId,
          locationId: locId,
          viName: pViName,
          enName: pEnName,
          isActive: p.isActive && loc.isActive,
        });
      }
    }

    // 6. User Location Assignments
    const assignments: [string, string][] = [
      ['cm_hanoi', 'hoang_thanh'],
      ['cm_hanoi', 'van_mieu'],
      ['cm_hue', 'dai_noi_hue'],
      ['cm_hue', 'hoi_an'],
      ['cm_saigon', 'dinh_doc_lap'],
      ['cm_saigon', 'bao_tang_tphcm'],
    ];
    for (const [username, locKey] of assignments) {
      const uid = userIds.get(username);
      const lid = locationIdByKey.get(locKey);
      if (uid && lid) {
        await client.query(
          `INSERT INTO user_location_assignment (user_id, location_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
          [uid, lid],
        );
      }
    }

    // 7. Narration Content, Versions, Audio, and Review History
    const adminId = userIds.get('admin')!;
    const cmHanoiId = userIds.get('cm_hanoi')!;
    const viVoiceId = voiceIdByLang.get('vi')!;
    const enVoiceId = voiceIdByLang.get('en')!;
    const jaVoiceId = voiceIdByLang.get('ja')!;
    const frVoiceId = voiceIdByLang.get('fr')!;

    type ContentSeedSpec = {
      poiId: number;
      lang: string;
      title: string;
      text: string;
      status: 'DRAFT' | 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED' | 'PUBLISHED' | 'UNPUBLISHED';
      needsReview: boolean;
      withAudio: boolean;
      audioSource?: 'TTS' | 'UPLOAD';
      reason?: string;
    };

    const contentSpecs: ContentSeedSpec[] = [];
    poiMetaList.forEach((p, idx) => {
      // Vietnamese content for every POI across varied workflow states
      if (idx < 7) {
        contentSpecs.push({
          poiId: p.poiId,
          lang: 'vi',
          title: p.viName,
          text: `Chào mừng quý khách đến với ${p.viName}. Đây là một trong những điểm nhấn kiến trúc và lịch sử tiêu biểu, lưu giữ nhiều dấu ấn văn hóa qua các triều đại Việt Nam.`,
          status: 'PUBLISHED',
          needsReview: false,
          withAudio: true,
          audioSource: idx % 2 === 0 ? 'TTS' : 'UPLOAD',
        });
      } else if (idx === 7 || idx === 8) {
        contentSpecs.push({
          poiId: p.poiId,
          lang: 'vi',
          title: p.viName,
          text: `Bài thuyết minh chi tiết về ${p.viName}, giới thiệu bối cảnh ra đời, giá trị nghệ thuật chạm khắc và các câu chuyện lịch sử gắn liền với công trình.`,
          status: 'PENDING_REVIEW',
          needsReview: false,
          withAudio: true,
          audioSource: 'TTS',
        });
      } else if (idx === 9) {
        contentSpecs.push({
          poiId: p.poiId,
          lang: 'vi',
          title: p.viName,
          text: `Nội dung ${p.viName} đã được Admin phê duyệt và sẵn sàng xuất bản lên hệ thống thuyết minh cho khách tham quan.`,
          status: 'APPROVED',
          needsReview: false,
          withAudio: true,
          audioSource: 'TTS',
        });
      } else if (idx === 10) {
        contentSpecs.push({
          poiId: p.poiId,
          lang: 'vi',
          title: p.viName,
          text: `Bản nháp thuyết minh ${p.viName} cần bổ sung thêm số liệu năm xây dựng và kiểm tra lại phát âm tên riêng.`,
          status: 'REJECTED',
          needsReview: false,
          withAudio: true,
          audioSource: 'TTS',
          reason: 'Cần bổ sung thêm thông tin niên đại xây dựng ở đoạn mở đầu.',
        });
      } else if (idx === 11) {
        contentSpecs.push({
          poiId: p.poiId,
          lang: 'vi',
          title: p.viName,
          text: `Nội dung ${p.viName} đang tạm gỡ xuất bản để cập nhật lại bản thu âm mới rõ nét hơn.`,
          status: 'UNPUBLISHED',
          needsReview: false,
          withAudio: true,
          audioSource: 'UPLOAD',
          reason: 'Tạm gỡ để thu âm lại chất lượng cao hơn.',
        });
      } else {
        contentSpecs.push({
          poiId: p.poiId,
          lang: 'vi',
          title: p.viName,
          text: `Bản nháp sơ bộ cho ${p.viName}. Đang chờ biên tập viên hoàn thiện văn bản và tạo giọng đọc AI.`,
          status: 'DRAFT',
          needsReview: false,
          withAudio: false,
        });
      }

      // English content for most POIs
      if (idx < 6) {
        contentSpecs.push({
          poiId: p.poiId,
          lang: 'en',
          title: p.enName,
          text: `Welcome to ${p.enName}. Stand here and take in the architectural harmony and historical stories that shaped this remarkable heritage site.`,
          status: 'PUBLISHED',
          needsReview: false,
          withAudio: true,
          audioSource: 'TTS',
        });
      } else if (idx === 6 || idx === 7) {
        contentSpecs.push({
          poiId: p.poiId,
          lang: 'en',
          title: p.enName,
          text: `AI-translated narration for ${p.enName}. Please review phrasing and cultural terms before submitting for final approval.`,
          status: 'DRAFT',
          needsReview: true,
          withAudio: false,
        });
      }

      // Japanese & French for top POIs
      if (idx < 3) {
        contentSpecs.push({
          poiId: p.poiId,
          lang: 'ja',
          title: `${p.enName} (日本語ガイド)`,
          text: `${p.enName}へようこそ。この歴史的な場所には、ベトナムの長い歴史と伝統的な建築美が息づいています。`,
          status: idx === 0 ? 'PUBLISHED' : 'PENDING_REVIEW',
          needsReview: idx !== 0,
          withAudio: true,
          audioSource: 'TTS',
        });
      }
      if (idx < 2) {
        contentSpecs.push({
          poiId: p.poiId,
          lang: 'fr',
          title: `${p.enName} (Guide Audio)`,
          text: `Bienvenue à ${p.enName}. Découvrez l'architecture traditionnelle et les récits historiques qui font la richesse de ce site patrimonial.`,
          status: 'PUBLISHED',
          needsReview: false,
          withAudio: true,
          audioSource: 'TTS',
        });
      }
    });

    const voiceMap: Record<string, number> = {
      vi: viVoiceId,
      en: enVoiceId,
      ja: jaVoiceId,
      fr: frVoiceId,
    };

    for (const spec of contentSpecs) {
      const ncRes = await client.query<{ content_id: string }>(
        `INSERT INTO narration_content (poi_id, language_code, needs_review)
         VALUES ($1, $2, $3)
         ON CONFLICT (poi_id, language_code) DO UPDATE SET needs_review = EXCLUDED.needs_review
         RETURNING content_id`,
        [spec.poiId, spec.lang, spec.needsReview],
      );
      const contentId = Number(ncRes.rows[0].content_id);
      const voiceId = voiceMap[spec.lang] ?? viVoiceId;

      const existingCv = await client.query<{ version_id: string }>(
        `SELECT version_id FROM content_version WHERE content_id = $1 ORDER BY version_number DESC LIMIT 1`,
        [contentId],
      );

      let versionId: number;
      if (existingCv.rows[0]) {
        versionId = Number(existingCv.rows[0].version_id);
        await client.query(
          `UPDATE content_version
           SET title = $2, narration_text = $3, status = $4, selected_voice_id = $5
           WHERE version_id = $1`,
          [versionId, spec.title, spec.text, spec.status, voiceId],
        );
      } else {
        const cvRes = await client.query<{ version_id: string }>(
          `INSERT INTO content_version (content_id, version_number, title, narration_text, status, selected_voice_id)
           VALUES ($1, 1, $2, $3, $4, $5)
           RETURNING version_id`,
          [contentId, spec.title, spec.text, spec.status, voiceId],
        );
        versionId = Number(cvRes.rows[0].version_id);
      }

      if (spec.withAudio) {
        const isTts = (spec.audioSource ?? 'TTS') === 'TTS';
        await client.query(
          `INSERT INTO audio (version_id, source_type, voice_id, file_path, file_format, file_size, is_valid, is_outdated)
           VALUES ($1, $2, $3, $4, 'mp3', $5, TRUE, FALSE)
           ON CONFLICT (version_id) DO UPDATE
             SET source_type = EXCLUDED.source_type,
                 voice_id = EXCLUDED.voice_id,
                 file_path = EXCLUDED.file_path,
                 is_valid = TRUE,
                 is_outdated = FALSE`,
          [
            versionId,
            isTts ? 'TTS' : 'UPLOAD',
            isTts ? voiceId : null,
            `mock://${isTts ? 'tts' : 'uploads'}/content-${versionId}.mp3`,
            isTts ? 245760 : 512000,
          ],
        );
      }

      // Seed review_history if empty for this version
      const histCount = await client.query<{ cnt: string }>(
        `SELECT COUNT(*) AS cnt FROM review_history WHERE version_id = $1`,
        [versionId],
      );
      if (Number(histCount.rows[0].cnt) === 0 && spec.status !== 'DRAFT') {
        await client.query(
          `INSERT INTO review_history (version_id, actor_user_id, event_type, acted_at)
           VALUES ($1, $2, 'SUBMIT', now() - interval '3 days')`,
          [versionId, cmHanoiId],
        );
        if (spec.status === 'REJECTED') {
          await client.query(
            `INSERT INTO review_history (version_id, actor_user_id, event_type, reason, acted_at)
             VALUES ($1, $2, 'REJECT', $3, now() - interval '2 days')`,
            [versionId, adminId, spec.reason ?? 'Cần chỉnh sửa lại nội dung'],
          );
        } else if (spec.status === 'APPROVED' || spec.status === 'PUBLISHED' || spec.status === 'UNPUBLISHED') {
          await client.query(
            `INSERT INTO review_history (version_id, actor_user_id, event_type, acted_at)
             VALUES ($1, $2, 'APPROVE', now() - interval '2 days')`,
            [versionId, adminId],
          );
          if (spec.status === 'PUBLISHED' || spec.status === 'UNPUBLISHED') {
            await client.query(
              `INSERT INTO review_history (version_id, actor_user_id, event_type, acted_at)
               VALUES ($1, $2, 'PUBLISH', now() - interval '1 day')`,
              [versionId, adminId],
            );
          }
          if (spec.status === 'UNPUBLISHED') {
            await client.query(
              `INSERT INTO review_history (version_id, actor_user_id, event_type, reason, acted_at)
               VALUES ($1, $2, 'UNPUBLISH', $3, now() - interval '12 hours')`,
              [versionId, adminId, spec.reason ?? 'Tạm gỡ để cập nhật'],
            );
          }
        }
      }
    }

    // 8. QR Codes for active POIs
    const publicBaseUrl = (process.env.PUBLIC_VISITOR_URL ?? 'http://localhost:5173').replace(/\/$/, '');
    const qrIdByPoi = new Map<number, number>();
    for (const p of poiMetaList.filter((item) => item.isActive)) {
      const qrRes = await client.query<{ qr_id: string }>(
        `INSERT INTO qr_code (poi_id, target_url)
         VALUES ($1, $2)
         ON CONFLICT (poi_id) DO UPDATE SET target_url = EXCLUDED.target_url
         RETURNING qr_id`,
        [p.poiId, `${publicBaseUrl}/visitor?poiId=${p.poiId}&source=qr`],
      );
      qrIdByPoi.set(p.poiId, Number(qrRes.rows[0].qr_id));
    }

    // 9. Activity Events & Visitor Presence (only add batch if < 20 events exist to stay clean)
    const existingEvents = await client.query<{ cnt: string }>(`SELECT COUNT(*) AS cnt FROM activity_event`);
    if (Number(existingEvents.rows[0].cnt) < 20) {
      const activePois = poiMetaList.filter((item) => item.isActive);
      const langs = ['vi', 'en', 'ja', 'fr'];
      for (let i = 0; i < 120; i++) {
        const p = activePois[i % activePois.length];
        const lang = langs[i % langs.length];
        const sessionKey = `mock-visitor-session-${(i % 25) + 1}`;
        const hoursAgo = (i * 2) % 140;
        const qrId = qrIdByPoi.get(p.poiId) ?? null;

        const mod = i % 4;
        if (mod === 0) {
          await client.query(
            `INSERT INTO activity_event (event_type, occurred_at, poi_id, location_id, language_code, anonymous_session_key)
             VALUES ('PAGE_VIEW', now() - ($1 || ' hours')::interval, $2, $3, $4, $5)`,
            [hoursAgo, p.poiId, p.locationId, lang, sessionKey],
          );
        } else if (mod === 1) {
          await client.query(
            `INSERT INTO activity_event (event_type, occurred_at, poi_id, location_id, language_code, qr_id, anonymous_session_key)
             VALUES ('QR_OPEN', now() - ($1 || ' hours')::interval, $2, $3, $4, $5, $6)`,
            [hoursAgo, p.poiId, p.locationId, lang, qrId, sessionKey],
          );
        } else if (mod === 2) {
          await client.query(
            `INSERT INTO activity_event (event_type, occurred_at, poi_id, location_id, language_code, anonymous_session_key)
             VALUES ('AUDIO_START', now() - ($1 || ' hours')::interval, $2, $3, $4, $5)`,
            [hoursAgo, p.poiId, p.locationId, lang, sessionKey],
          );
        } else {
          const durationMs = 25000 + (i % 6) * 22000;
          await client.query(
            `INSERT INTO activity_event (event_type, occurred_at, poi_id, location_id, language_code, duration_ms, anonymous_session_key)
             VALUES ('AUDIO_PLAY_DURATION', now() - ($1 || ' hours')::interval, $2, $3, $4, $5, $6)`,
            [hoursAgo, p.poiId, p.locationId, lang, durationMs, sessionKey],
          );
        }
      }
    }

    // Active visitors online in last 5 minutes
    for (let i = 1; i <= 8; i++) {
      await client.query(
        `INSERT INTO visitor_presence (anonymous_session_key, last_seen_at)
         VALUES ($1, now() - ($2 || ' minutes')::interval)
         ON CONFLICT (anonymous_session_key) DO UPDATE SET last_seen_at = EXCLUDED.last_seen_at`,
        [`live-visitor-demo-${i}`, i % 4],
      );
    }

    await client.query('COMMIT');
    console.log('Mock data inserted successfully!');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

seedMock().catch((error: unknown) => {
  console.error('Mock seed failed:', error);
  process.exitCode = 1;
});
