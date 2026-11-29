INSERT OR IGNORE INTO site_settings (
  id, app_name, tagline, primary_color, accent_color, banner_text, maintenance_mode,
  disclaimer_text, free_daily_limit, premium_price_inr, premium_monthly_limit, default_retention_days, config_version
) VALUES (
  1,
  'AT Friends',
  'AI Government & Legal Document Drafter',
  '#0f172a',
  '#38bdf8',
  'सरकारी और विधिक पत्र शुद्ध हिंदी एवं अंग्रेज़ी में 10 सेकंड में तैयार करें',
  0,
  'यह एक AI-सहायता प्राप्त दस्तावेज़ ड्राफ्टिंग टूल है। किसी भी कार्यालय, बैंक, थाना या न्यायालय में जमा करने से पहले सभी तथ्य व विवरण स्वयं जांच लें।',
  5,
  199,
  300,
  90,
  1
);

INSERT OR IGNORE INTO categories (id, name_en, name_hi, description_en, description_hi, icon, sort_order, is_active) VALUES
  ('cat_govt', 'Government Applications', 'सरकारी प्रार्थना पत्र', 'Official letters to DM, SDM, BDO, Electricity & Municipal offices.', 'जिलाधिकारी, उपजिलाधिकारी, विद्युत एवं नगर निकाय हेतु आधिकारिक पत्र।', 'landmark', 1, 1),
  ('cat_police', 'Police Applications', 'पुलिस एवं थाना प्रार्थना पत्र', 'FIR/NCR reports, lost item applications, and SHO complaints.', 'थाना प्रभारी को गुमशुदगी, शिकायत एवं सूचना हेतु प्रार्थना पत्र।', 'shield', 2, 1),
  ('cat_court', 'Court and Legal Drafts', 'न्यायालय एवं विधिक ड्राफ्ट', 'Adjournment requests, affidavits, and formal legal notices.', 'न्यायालय में तारीख बढ़ाने की अर्जी, शपथ पत्र एवं विधिक नोटिस।', 'scale', 3, 1),
  ('cat_bank', 'Bank Applications', 'बैंक प्रार्थना पत्र', 'KYC update, account closure, mobile change & passbook requests.', 'केवाईसी अपडेट, खाता बंद करने व मोबाइल नंबर बदलने हेतु बैंक पत्र।', 'credit-card', 4, 1),
  ('cat_tehsil', 'Tehsil and Public Services', 'तहसील एवं जनसेवा', 'Income, caste, domicile, land measurement & revenue applications.', 'आय, जाति, निवास, भूमि पैमाइश व राजस्व संबंधी प्रार्थना पत्र।', 'building', 5, 1),
  ('cat_edu', 'Educational Applications', 'शैक्षणिक प्रार्थना पत्र', 'TC, character certificate, leave & marksheet correction letters.', 'टीसी, चरित्र प्रमाण पत्र, अवकाश व अंकपत्र संशोधन हेतु पत्र।', 'graduation-cap', 6, 1),
  ('cat_general', 'General Applications', 'सामान्य प्रार्थना पत्र', 'Rent agreements, NOC drafts, and custom official letters.', 'किरायानामा, अनापत्ति प्रमाण पत्र (NOC) व अन्य सामान्य पत्र।', 'file-text', 7, 1);

INSERT OR IGNORE INTO templates (id, category_id, title_en, title_hi, description_en, description_hi, system_prompt, is_active, sort_order) VALUES
  (
    'tpl_police_lost',
    'cat_police',
    'Lost Mobile / Document Report',
    'मोबाइल / दस्तावेज़ गुमशुदगी प्रार्थना पत्र',
    'Application to Station House Officer (SHO) for lost mobile or ID.',
    'थाना प्रभारी को मोबाइल या महत्वपूर्ण कागजात खोने की सूचना हेतु प्रार्थना पत्र।',
    'Draft a formal Indian Police Station (Thana Prabhari) application reporting a lost item. Use standard Indian official format (Seva mein, Shriman Thana Prabhari, Vishay, Mahoday, Prarthi, Dinank).',
    1,
    1
  ),
  (
    'tpl_court_adjourn',
    'cat_court',
    'Adjournment Application (Tarikh)',
    'न्यायालय में तारीख बढ़ाने हेतु प्रार्थना पत्र',
    'Formal request seeking next hearing date before Honble Court.',
    'माननीय न्यायालय के समक्ष आगामी तिथि नियत करने हेतु प्रार्थना पत्र।',
    'Draft a formal Indian Court adjournment application seeking a next date of hearing due to genuine inability of the party/counsel. Keep court decorum and standard Indian procedural structure.',
    1,
    1
  ),
  (
    'tpl_bank_kyc',
    'cat_bank',
    'Bank KYC / Account Service Request',
    'बैंक केवाईसी / खाता सेवा प्रार्थना पत्र',
    'Application to Branch Manager for KYC update or account service.',
    'शाखा प्रबंधक को केवाईसी अपडेट या खाते से संबंधित कार्य हेतु पत्र।',
    'Draft a formal application addressed to a Bank Branch Manager for account service / KYC update.',
    1,
    1
  ),
  (
    'tpl_govt_bijli',
    'cat_govt',
    'Electricity Bill / Meter Complaint',
    'विद्युत बिल / खराब मीटर सुधार प्रार्थना पत्र',
    'Application to Executive Engineer / SDO for faulty meter or wrong bill.',
    'अधिशासी अभियंता / एसडीओ को खराब मीटर या गलत बिजली बिल सुधार हेतु पत्र।',
    'Draft a formal application to the Electricity Department (SDO / Executive Engineer) regarding meter fault or billing correction.',
    1,
    1
  ),
  (
    'tpl_edu_tc',
    'cat_edu',
    'Transfer Certificate (TC) Application',
    'स्थानांतरण प्रमाण पत्र (TC) हेतु प्रार्थना पत्र',
    'Formal application to Principal for issuing Transfer Certificate.',
    'प्रधानाचार्य को स्थानांतरण प्रमाण पत्र (टीसी) निर्गत करने हेतु प्रार्थना पत्र।',
    'Draft a formal application to a School/College Principal requesting issuance of Transfer Certificate (TC).',
    1,
    1
  );

INSERT OR IGNORE INTO template_fields (id, template_id, field_key, label_en, label_hi, field_type, placeholder_en, placeholder_hi, options_json, max_length, is_required, sort_order) VALUES
  ('fld_1', 'tpl_police_lost', 'applicant_name', 'Applicant Full Name', 'प्रार्थी का पूरा नाम', 'text', 'e.g. Ramesh Kumar', 'जैसे: रमेश कुमार', '[]', 120, 1, 1),
  ('fld_2', 'tpl_police_lost', 'father_name', 'Father / Husband Name', 'पिता / पति का नाम', 'text', 'e.g. Suresh Kumar', 'जैसे: सुरेश कुमार', '[]', 120, 1, 2),
  ('fld_3', 'tpl_police_lost', 'address', 'Full Address', 'पूरा पता (ग्राम/मोहल्ला, थाना, जिला)', 'textarea', 'Village, Post, PS, District', 'ग्राम, पोस्ट, थाना, जिला', '[]', 300, 1, 3),
  ('fld_4', 'tpl_police_lost', 'police_station', 'Police Station & District', 'थाना एवं जिला का नाम', 'text', 'e.g. Thana Phoolpur, Azamgarh', 'जैसे: थाना फूलपुर, आजमगढ़', '[]', 150, 1, 4),
  ('fld_5', 'tpl_police_lost', 'incident_details', 'Lost Item Details, Date & Place', 'खोई हुई वस्तु का विवरण, दिनांक व स्थान', 'textarea', 'Item model/ID, date, approximate time and location', 'वस्तु का नाम/नंबर, खोने की तारीख, समय व स्थान', '[]', 600, 1, 5),

  ('fld_6', 'tpl_court_adjourn', 'court_name', 'Court Name', 'न्यायालय का नाम', 'text', 'e.g. Nyayalaya Civil Judge (J.D.)', 'जैसे: न्यायालय सिविल जज (जू.डि.)', '[]', 180, 1, 1),
  ('fld_7', 'tpl_court_adjourn', 'case_title', 'Case Number & Parties (If known)', 'मुकदमा संख्या व पक्षकार (यदि ज्ञात हो)', 'text', 'Leave blank if unknown', 'यदि ज्ञात न हो तो खाली छोड़ें', '[]', 180, 0, 2),
  ('fld_8', 'tpl_court_adjourn', 'applicant_name', 'Applicant / Party Name', 'प्रार्थी / पक्षकार का नाम', 'text', 'Full Name', 'पूरा नाम', '[]', 120, 1, 3),
  ('fld_9', 'tpl_court_adjourn', 'reason', 'Genuine Reason for Adjournment', 'तारीख बढ़ाने का वास्तविक कारण', 'textarea', 'e.g. Sudden illness / out of station', 'जैसे: अचानक अस्वस्थ हो जाने के कारण', '[]', 500, 1, 4),

  ('fld_10', 'tpl_bank_kyc', 'account_holder', 'Account Holder Name', 'खाताधारक का नाम', 'text', 'Full Name as per passbook', 'पासबुक के अनुसार नाम', '[]', 120, 1, 1),
  ('fld_11', 'tpl_bank_kyc', 'account_number', 'Account Number', 'खाता संख्या', 'text', 'Enter account number', 'खाता संख्या लिखें', '[]', 40, 1, 2),
  ('fld_12', 'tpl_bank_kyc', 'bank_branch', 'Bank & Branch Name', 'बैंक एवं शाखा का नाम', 'text', 'e.g. SBI Phoolpur Branch', 'जैसे: एसबीआई शाखा फूलपुर', '[]', 150, 1, 3),
  ('fld_13', 'tpl_bank_kyc', 'request_type', 'Service Required', 'आवश्यक सेवा चुनें', 'select', '', '', '["KYC Update","Mobile Number Change","Account Closure","Passbook Re-issue"]', 80, 1, 4),

  ('fld_14', 'tpl_govt_bijli', 'consumer_name', 'Consumer Name', 'उपभोक्ता का नाम', 'text', 'Full Name', 'पूरा नाम', '[]', 120, 1, 1),
  ('fld_15', 'tpl_govt_bijli', 'account_id', 'Electricity Account / Connection ID', 'विद्युत कनेक्शन / खाता संख्या', 'text', '10-digit Consumer ID', 'उपभोक्ता संख्या लिखें', '[]', 50, 1, 2),
  ('fld_16', 'tpl_govt_bijli', 'division_office', 'Sub-Division / Office Name', 'विद्युत उपकेंद्र / कार्यालय का नाम', 'text', 'e.g. SDO Office Phoolpur', 'जैसे: उपखंड अधिकारी कार्यालय फूलपुर', '[]', 150, 1, 3),
  ('fld_17', 'tpl_govt_bijli', 'problem_desc', 'Complaint Details', 'समस्या का विवरण', 'textarea', 'Describe meter fault or billing issue', 'खराब मीटर या गलत बिल का विवरण लिखें', '[]', 500, 1, 4),

  ('fld_18', 'tpl_edu_tc', 'student_name', 'Student Full Name', 'छात्र / छात्रा का पूरा नाम', 'text', 'Full Name', 'पूरा नाम', '[]', 120, 1, 1),
  ('fld_19', 'tpl_edu_tc', 'father_name', 'Father Name', 'पिता का नाम', 'text', 'Father Name', 'पिता का नाम', '[]', 120, 1, 2),
  ('fld_20', 'tpl_edu_tc', 'class_year', 'Class & Session', 'कक्षा एवं सत्र', 'text', 'e.g. Class 10 (2026-27)', 'जैसे: कक्षा 10 (2026-27)', '[]', 80, 1, 3),
  ('fld_21', 'tpl_edu_tc', 'school_name', 'School / College Name', 'विद्यालय / महाविद्यालय का नाम', 'text', 'Institution Name & Address', 'विद्यालय का नाम व पता', '[]', 180, 1, 4),
  ('fld_22', 'tpl_edu_tc', 'reason', 'Reason for TC', 'टीसी लेने का कारण', 'text', 'e.g. Further studies in another city', 'जैसे: आगे की पढ़ाई हेतु अन्यत्र प्रवेश', '[]', 250, 1, 5);
  
