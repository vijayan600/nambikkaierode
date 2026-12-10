-- 003_seed_erode.sql | Erode data (erode.nic.in + IP India GI record). Safe to run again.
-- No prices and no coordinates on purpose: neither source gives them.

insert into districts (id, name) values ('erode','Erode') on conflict (id) do nothing;
insert into hubs (district_id, name) values ('erode','Nambikkai Erode') on conflict (name) do nothing;

insert into gi_records (name, application_no, status, certificate_no, certificate_date, valid_upto, source_url)
values ('Bhavani Jamakkalam', 16, 'Registered', 9, '2005-07-05', '2034-10-24', 'https://search.ipindia.gov.in/GIRPublicSearch/Application/Details/16')
on conflict (application_no) do nothing;

-- places (published = false until you add lat/lng)
insert into places (id, name, category, summary, visitor_notes, address, distance_note, source, published) values
('govt-museum-erode','Government Museum, Erode','Museum','Museum for culture and history lovers.',null,'Curator, Government Museum, V.O.C. Park Campus, Erode - 638 003','In Erode city','https://erode.nic.in/tourism/tourist-places/',false),
('vellode-bird-sanctuary','Vellode Bird Sanctuary','Nature','Large lake surrounded by bushes, a bird sanctuary.','Wetland lake for migratory birds, roughly Nov-Mar; PDFs disagree on area (77 vs 80 hectares), verify before showing.',null,'About 15 km from Erode','https://erode.nic.in/tourism/tourist-places/',false),
('bhavanisagar-dam','Bhavanisagar Dam','Nature / Dam','Dam across the Bhavani river.','Large earthen dam near the Nilgiri foothills with landscaped park; near Sathyamangalam Tiger Reserve. Park access and forest entry must be confirmed locally.',null,'About 16 km from Sathyamangalam, across the Bhavani river','https://erode.nic.in/tourism/tourist-places/',false),
('kodiveri-dam','Kodiveri Dam','Nature / Dam','Dam near Gobichettipalayam.','Check dam across the Bhavani river near Gobichettipalayam with a wide waterfall; popular for family picnics. Safety/bathing claims in the PDF are unverified, do not show them.',null,'About 10 km from Gobichettipalayam','https://erode.nic.in/tourism/tourist-places/',false),
('bannari-amman-temple','Bannari Amman Temple','Temple','A famous temple near Sathyamangalam.',null,null,'75 km from Erode, 10 km from Sathyamangalam','https://erode.nic.in/tourism/tourist-places/',false),
('thindalmalai-murugan-temple','Thindalmalai Murugan Temple','Temple','Murugan temple on Thindalmalai.','Hilltop temple (Sri Velayudha Swamy Temple) with a golden gopuram and city views.',null,'5 km from Erode','https://erode.nic.in/tourism/tourist-places/',false),
('chennimalai-murugan-temple','Chennimalai Murugan Temple','Temple','Murugan temple at Chennimalai.','Hill shrine reached by roughly 1,300+ steps (PDFs say 1,300 and 1,320) or a ghat road; surrounded by weaving villages.',null,'About 30 km from Erode, 12 km from Perundurai','https://erode.nic.in/tourism/tourist-places/',false),
('bhavani-sangameshwarar-temple','Sangameshwarar Temple, Bhavani','Temple','Confluence of three rivers: Cauvery, Bhavani and the invisible Amudha.','Temple at Kooduthurai, the confluence of Cauvery, Bhavani and Amudha rivers.',null,'About 15 km from Erode','https://erode.nic.in/tourism/tourist-places/',false)
on conflict (id) do nothing;

-- catalog items (product types)
insert into catalog_items (id, name, category, gi_record_id, gi_claim, hubs, notes, verified, source) values
('bhavani-jamakkalam','Bhavani Jamakkalam','Textile',(select id from gi_records where application_no = 16),'GI Registered, application no. 16',array['Bhavani'],'Textile & Textile Goods',true,'https://search.ipindia.gov.in/GIRPublicSearch/Application/Details/16'),
('erode-manjal','Erode Manjal (turmeric)',null,null,'PDF says GI tag awarded in 2019; verify in the IP India GI registry before showing a GI badge',array['Erode Regulated Market Committee (Perundurai Rd)','Nethaji Rd spice mandis']::text[],'Golden-yellow fingers and bulbs, sold wholesale and retail.',false,'uploaded PDFs, unverified'),
('chennimalai-handloom','Chennimalai handloom (bedsheets, towels, home furnishings)',null,null,null,array['Chennimalai weaver societies (about 30 km from Erode)']::text[],'Jacquard-woven cotton on wooden and frame looms. The Chennimalai Weavers Co-op is also a GI authorized user for Bhavani Jamakkalam (AU/83/GI/16/18).',false,'uploaded PDFs, unverified'),
('erode-cotton-powerloom','Erode cotton and powerloom textiles',null,null,null,array['Gani Market (Texvalley, central Erode textile hubs)']::text[],'Lungis, sarees, dress materials, wholesale cotton fabrics.',false,'uploaded PDFs, unverified'),
('goli-soda','Goli soda (Codd-neck bottle soda)',null,null,null,array['See local_shops']::text[],'Flavours such as paneer, ginger, lemon, nannari.',false,'uploaded PDFs, unverified')
on conflict (id) do nothing;

-- sellers: 34 GI authorized users (from the GI registry). All 'pending': only an admin can verify.
with gi as (select id from gi_records where application_no = 16)
insert into sellers (slug, business_name, seller_type, address, gi_record_id, gi_authorized_user_no, status, from_seed)
select v.slug, v.name, v.type, v.addr, gi.id, v.au, 'pending', true
from gi, (values
('erode-cooperative-intensive-1','Erode Cooperative Intensive Handloom Development Project Ltd., E.H.55','weaver_society','No.31 Ayankadu, A Sokapuram, Veerappan Sathuram Post','AU / 66 / GI /16 / 1'),
('alampalayam-weavers-co-op-pr-2','Alampalayam Weavers Co-op. Production & Sale Society Ltd., A.A 316','weaver_society','Alampalayam (P.O). Anthiyur Via, Bhavani: Taluk','AU / 67 / GI /16 / 2'),
('arignar-anna-handloom-weaver-3','Arignar Anna Handloom Weavers Co-op. Production & Sale Society Ltd. E.H.200','weaver_society','No.109, Varnapuram, 5th Street, Bhavani','AU / 68 / GI /16 / 3'),
('the-bhavani-kudal-bagath-sin-4','The Bhavani Kudal Bagath Singh P & Indl Weavers Co-op. Production & Sale Society Ltd., E.H.68','weaver_society','Kadayampatti - Bhavani','AU / 69 / GI /16 / 4'),
('appakkudal-harijan-primary-c-5','Appakkudal Harijan Primary-Cum-Industrial Handloom Weavers, Co-op. Production & Sale Society Ltd., E.H.134','weaver_society','Appakkudal, Sakthinagar, Bhavani - Taluk','AU / 70 / GI /16 / 5'),
('elango-weavers-co-op-product-6','Elango Weavers, Co-op. Production & Sale Society Ltd., E.H.71','weaver_society','Kuruppanaickenpalayam (P.O), Bhavani-Taluk','AU / 71 / GI /16 / 6'),
('annai-sathya-weavers-co-op-p-7','Annai Sathya Weavers, Co-op. Production & Sale Society Ltd., E.H.62','weaver_society','No. 2/1060, Main Road, Kuruppanaickenpalayam (P.O), Bhavani-Taluk','AU / 72 / GI /16 / 7'),
('the-jambai-industrial-weaver-8','The Jambai Industrial Weavers, Co-op. Production & Sale Society Ltd., A.A.468','weaver_society','Jambai, Bhavani - Taluk','AU / 73 / GI /16 / 8'),
('thavittupalayam-weavers-co-o-9','Thavittupalayam Weavers, Co-op. Production & Sale Society Ltd., E.H.180','weaver_society','Thavittupalayam, Anthiyur (P.O), Bhavani - Taluk','AU / 74 / GI /16 / 9'),
('athiparasakthi-weavers-co-op-10','Athiparasakthi Weavers, Co-op. Production & Sale Society Ltd., E.H.84','weaver_society','Thavittupalayam, Anthiyur (P.O), Bhavani - Taluk','AU / 75 / GI /16 / 10'),
('annai-indira-gandhi-weavers-11','Annai Indira Gandhi Weavers, Co-op. Production & Sale Society Ltd., E.H.149','weaver_society','Brammadesam (P.O), Sakthi Nagar Via, Bhavani -Taluk','AU / 76 / GI /16 / 11'),
('rani-anna-weavers-co-op-prod-12','Rani Anna Weavers, Co-op. Production & Sale Society Ltd., E.H.78','weaver_society','Bommanpatti, Kavindapadi (P.O), Bhavani - Taluk','AU / 77 / GI /16 / 12'),
('bharathi-weavers-co-op-produ-13','Bharathi Weavers, Co-op. Production & Sale Society Ltd., E.H.128','weaver_society','Vinayagar Kovil St, Dhavalapettai (P.O), Bhavani Taluk','AU / 78 / GI /16 / 13'),
('bommanpatti-weavers-co-op-pr-14','Bommanpatti Weavers Co-op. Production & Sale Society Ltd., E.H.141','weaver_society','Bommanpatti, Vellithirupur (P.O), Bhavani Taluk','AU / 79 / GI /16 / 14'),
('thiru-vi-ka-weavers-co-op-pr-15','Thiru.VI.KA Weavers, Co-op. Production & Sale Society Ltd., E.H.61','weaver_society','Moongilpatti - Kilvani (P.O) Bhavani','AU / 80 / GI /16 / 15'),
('sakthi-vinayaga-handloom-wea-16','Sakthi Vinayaga Handloom Weavers, Co-op. Production & Sale Society Ltd., E.H.195','weaver_society','A.Pudupalayam, Sakthi Nagar (P.O), Bhavani Taluk','AU / 81 / GI /16 / 16'),
('tamilan-handloom-weavers-co-17','Tamilan Handloom Weavers, Co-op. Production & Sale Society Ltd., E.H.202','weaver_society','Oricheri Pudur, Oricheri (P.O), Bhavani Taluk','AU / 82 / GI /16 / 17'),
('the-chennimalai-weavers-co-o-18','The Chennimalai Weavers Co-op. Production & Sale Society Ltd., No.K.885','weaver_society','AppaiChetty Street, Chennimalai','AU / 83 / GI /16 / 18'),
('urachikottai-weavers-co-op-p-19','Urachikottai Weavers, Co-op. Production & Sale Society Ltd., E.H.158','weaver_society','Urachikottai, Kuruppannaickenpalayam, Bhavani Taluk','AU / 84 / GI /16 / 19'),
('bhavani-weavers-co-op-produc-20','Bhavani Weavers Co-op. Production and Sale Society Ltd., No.E.H,29','weaver_society','No. 80 Main Road, Bhavani','AU / 85 / GI /16 / 20'),
('shri-b-s-kanniyappan-proprie-21','Shri. B.S.Kanniyappan, Proprietor, Jayabal Textiles','shop','No. 164 Palaniandaver Kovil Street, Opp. Omkaliamman Kovil, Bhavani','AU / 86 / GI /16 / 21'),
('sri-madheswaran-weavers-co-o-22','Sri Madheswaran Weavers, Co-op. Production & Sale Society Ltd., E.H.82','weaver_society','Sethunampalayam, Chinthagoundampalayam (P.O) Bhavani Taluk','AU / 87 / GI /16 / 22'),
('the-moolapalayam-primary-cum-23','The Moolapalayam Primary Cum Industrial Weavers Co-op. Production and Sale Society Ltd., No.E.H.70','weaver_society','Moolapalayam, Elavamalai (P.O)','AU / 88 / GI /16 / 23'),
('sri-venkateswara-weavers-co-24','Sri Venkateswara Weavers, Co-op. Production & Sale Society Ltd., No.E.H.109','weaver_society','Paruvachi Kattur, Paruvachi (P.O), Bhavani Taluk','AU / 89 / GI /16 / 24'),
('annai-bhavani-weavers-co-op-25','Annai Bhavani Weavers Co-op. Production and Sale Society Ltd., No.E.H.106','weaver_society','No.112, Sathy Main Road, Jambai, Bhavani Taluk','AU / 90 / GI /16 / 25'),
('the-moovendar-weavers-co-op-26','The Moovendar Weavers Co-op. Production and Sale Society Ltd., No.E.H.88','weaver_society','Main Road, Kuruppanaickenpalayam, Bhavani Taluk','AU / 91 / GI /16 / 26'),
('annai-bagavathiamman-cotton-27','Annai Bagavathiamman Cotton Cum Silk Weavers, Co-op. Production & Sale Society Ltd., E.H.212','weaver_society','Thavittupalayam (P.O), Bhavani Taluk','AU / 92 / GI /16 / 27'),
('the-chinthamani-weavers-co-o-28','The Chinthamani Weavers, Co-op. Production & Sale Society Ltd., E.H.74','weaver_society','No.186, Palaniandavar Kovil St, Bhavani (P.O)','AU / 93 / GI /16 / 28'),
('arul-jothi-handloom-weavers-29','Arul Jothi Handloom Weavers, Co-op. Production & Sale Society Ltd., A.A.378','weaver_society','Kondayampalayam (P.O) Gobi Taluk','AU / 94 / GI /16 / 29'),
('guruvareddiyur-kumaran-weave-30','Guruvareddiyur Kumaran Weavers, Co-op. Production & Sale Society Ltd., K.1173','weaver_society','Guruvareddiyur (P.O), Bhavani Taluk','AU / 95 / GI /16 / 30'),
('e-26-1-sri-sangameswara-maha-31','E 26 1 Sri Sangameswara Mahalir Primary Handloom Weavers Co-Operative Production and Sales Society Limited','weaver_society','Taluk: Bhavani','AU/33223/GI/16/31'),
('e-h-238-rajiv-gandhi-primary-32','E H 238, Rajiv Gandhi Primary Handloom Weavers Co-Operative Production and Sales Society Limited','weaver_society','Kuruppanaickenpalayam, Taluk: Bhavani','AU/33224/GI/16/32'),
('e-h-257-m-g-r-primary-handlo-33','E H 257, M.G.R Primary Handloom Weavers Co-Operative Production and Sales Society Limited','weaver_society','Kuruppanaickenpalayam, Taluk: Bhavani','AU/33225/GI/16/33'),
('tamil-nadu-handloom-weavers-34','Tamil Nadu Handloom Weavers CO-Operative Society Ltd (Co-Optex)','weaver_society','Bala Sundaram Building 350, Pantheon Road, Egmore','AU/36090/GI/16/34')
) as v(slug, name, type, addr, au)
on conflict (slug) do nothing;

-- 6 local shops (from the uploaded PDFs, unverified)
insert into sellers (slug, business_name, seller_type, address, status, from_seed) values
('kaaraalan-goli-soda','Kaaraalan Goli Soda','manufacturer','Opposite Thamarai School, Thamaraipalayam, Erode, TN 638152','pending',true),
('rg-village-goli-soda','RG Village Goli Soda','manufacturer','SKP Complex, Annamaduvu, Pachampalayam Post, Anthiyur, Erode District, TN 638314','pending',true),
('veeran-goli-soda','Veeran Goli Soda','manufacturer','Sri Ram Nagar, 12/634, Ayegoundanpalayam, Kullampalayam, Erode District, TN 638057','pending',true),
('golden-goli-soda','Golden Goli Soda (Countryside F&B)','shop','Erode District, Tamil Nadu','pending',true),
('manohar-cooldrinks','Manohar Cooldrinks & Ice Cream','shop','59/166, Nehruji Street, Nadarmedu, Erode, TN 638002','pending',true),
('maruti-cool-drinks','Maruti Cool Drinks & K.V.P.K Lemon Soda','shop','Sathy Rd (Erode Fort, 638003) and Sanjay Nagar Rd (Sampath Nagar, 638011)','pending',true)
on conflict (slug) do nothing;

-- check
select (select count(*) from places) as places, (select count(*) from sellers) as sellers,
       (select count(*) from catalog_items) as catalog_items, (select count(*) from gi_records) as gi_records;