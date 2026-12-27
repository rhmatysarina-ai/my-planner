// Surah names, and the words said in prayer (Arabic checked against Hisn al-Muslim).
const SURAHS = [["Al-Fatihah","The Opener",7],["Al-Baqarah","The Cow",286],["Ali 'Imran","Family of Imran",200],["An-Nisa","The Women",176],["Al-Ma'idah","The Table Spread",120],["Al-An'am","The Cattle",165],["Al-A'raf","The Heights",206],["Al-Anfal","The Spoils of War",75],["At-Tawbah","The Repentance",129],["Yunus","Jonah",109],["Hud","Hud",123],["Yusuf","Joseph",111],["Ar-Ra'd","The Thunder",43],["Ibrahim","Abraham",52],["Al-Hijr","The Rocky Tract",99],["An-Nahl","The Bee",128],["Al-Isra","The Night Journey",111],["Al-Kahf","The Cave",110],["Maryam","Mary",98],["Taha","Ta-Ha",135],["Al-Anbya","The Prophets",112],["Al-Hajj","The Pilgrimage",78],["Al-Mu'minun","The Believers",118],["An-Nur","The Light",64],["Al-Furqan","The Criterion",77],["Ash-Shu'ara","The Poets",227],["An-Naml","The Ant",93],["Al-Qasas","The Stories",88],["Al-'Ankabut","The Spider",69],["Ar-Rum","The Romans",60],["Luqman","Luqman",34],["As-Sajdah","The Prostration",30],["Al-Ahzab","The Combined Forces",73],["Saba","Sheba",54],["Fatir","Originator",45],["Ya-Sin","Ya Sin",83],["As-Saffat","Those who set the Ranks",182],["Sad","The Letter \"Saad\"",88],["Az-Zumar","The Troops",75],["Ghafir","The Forgiver",85],["Fussilat","Explained in Detail",54],["Ash-Shuraa","The Consultation",53],["Az-Zukhruf","The Ornaments of Gold",89],["Ad-Dukhan","The Smoke",59],["Al-Jathiyah","The Crouching",37],["Al-Ahqaf","The Wind-Curved Sandhills",35],["Muhammad","Muhammad",38],["Al-Fath","The Victory",29],["Al-Hujurat","The Rooms",18],["Qaf","The Letter \"Qaf\"",45],["Adh-Dhariyat","The Winnowing Winds",60],["At-Tur","The Mount",49],["An-Najm","The Star",62],["Al-Qamar","The Moon",55],["Ar-Rahman","The Beneficent",78],["Al-Waqi'ah","The Inevitable",96],["Al-Hadid","The Iron",29],["Al-Mujadila","The Pleading Woman",22],["Al-Hashr","The Exile",24],["Al-Mumtahanah","She that is to be examined",13],["As-Saf","The Ranks",14],["Al-Jumu'ah","The Congregation, Friday",11],["Al-Munafiqun","The Hypocrites",11],["At-Taghabun","The Mutual Disillusion",18],["At-Talaq","The Divorce",12],["At-Tahrim","The Prohibition",12],["Al-Mulk","The Sovereignty",30],["Al-Qalam","The Pen",52],["Al-Haqqah","The Reality",52],["Al-Ma'arij","The Ascending Stairways",44],["Nuh","Noah",28],["Al-Jinn","The Jinn",28],["Al-Muzzammil","The Enshrouded One",20],["Al-Muddaththir","The Cloaked One",56],["Al-Qiyamah","The Resurrection",40],["Al-Insan","The Man",31],["Al-Mursalat","The Emissaries",50],["An-Naba","The Tidings",40],["An-Nazi'at","Those who drag forth",46],["'Abasa","He Frowned",42],["At-Takwir","The Overthrowing",29],["Al-Infitar","The Cleaving",19],["Al-Mutaffifin","The Defrauding",36],["Al-Inshiqaq","The Sundering",25],["Al-Buruj","The Mansions of the Stars",22],["At-Tariq","The Nightcommer",17],["Al-A'la","The Most High",19],["Al-Ghashiyah","The Overwhelming",26],["Al-Fajr","The Dawn",30],["Al-Balad","The City",20],["Ash-Shams","The Sun",15],["Al-Layl","The Night",21],["Ad-Duhaa","The Morning Hours",11],["Ash-Sharh","The Relief",8],["At-Tin","The Fig",8],["Al-'Alaq","The Clot",19],["Al-Qadr","The Power",5],["Al-Bayyinah","The Clear Proof",8],["Az-Zalzalah","The Earthquake",8],["Al-'Adiyat","The Courser",11],["Al-Qari'ah","The Calamity",11],["At-Takathur","The Rivalry in world increase",8],["Al-'Asr","The Declining Day",3],["Al-Humazah","The Traducer",9],["Al-Fil","The Elephant",5],["Quraysh","Quraysh",4],["Al-Ma'un","The Small kindnesses",7],["Al-Kawthar","The Abundance",3],["Al-Kafirun","The Disbelievers",6],["An-Nasr","The Divine Support",3],["Al-Masad","The Palm Fiber",5],["Al-Ikhlas","The Sincerity",4],["Al-Falaq","The Daybreak",5],["An-Nas","Mankind",6]];
const WORDS = {
 "steps": [
  [
   "Start",
   "Standing, hands raised",
   [
    [
     "اللَّهُ أَكْبَرُ",
     "Allaahu akbar",
     "Allah is the greatest"
    ]
   ]
  ],
  [
   "Opening words",
   "Quietly, in the first rak‘ah",
   [
    [
     "سُبْحَانَكَ اللَّهُمَّ وَبِحَمْدِكَ، وَتَبَارَكَ اسْمُكَ، وَتَعَالَى جَدُّكَ، وَلَا إِلَهَ غَيْرُكَ",
     "Subḥaanakallaahumma wa biḥamdik, wa tabaarakasmuk, wa ta‘aalaa jadduk, wa laa ilaaha ghayruk",
     "Glory and praise be to You, O Allah. Blessed is Your name, exalted is Your majesty, and there is no god but You."
    ]
   ]
  ],
  [
   "Before reciting",
   "Then Al-Fatihah, in every rak‘ah. After it say Aameen, and in the first two add a short surah.",
   [
    [
     "أَعُوذُ بِاللَّهِ مِنَ الشَّيْطَانِ الرَّجِيمِ",
     "A‘oodhu billaahi minash-shayṭaanir-rajeem",
     "I seek refuge with Allah from the accursed devil."
    ]
   ],
   1
  ],
  [
   "Bowing (ruku)",
   "Three times",
   [
    [
     "سُبْحَانَ رَبِّيَ الْعَظِيمِ",
     "Subḥaana rabbiyal-‘aẓeem",
     "Glory be to my Lord, the Most Great."
    ]
   ]
  ],
  [
   "Standing up again",
   "First while rising, then when upright",
   [
    [
     "سَمِعَ اللَّهُ لِمَنْ حَمِدَهُ",
     "Sami‘allaahu liman ḥamidah",
     "Allah hears the one who praises Him."
    ],
    [
     "رَبَّنَا وَلَكَ الْحَمْدُ",
     "Rabbanaa wa lakal-ḥamd",
     "Our Lord, and all praise is Yours."
    ]
   ]
  ],
  [
   "Prostrating (sujood)",
   "Three times, in both prostrations",
   [
    [
     "سُبْحَانَ رَبِّيَ الْأَعْلَى",
     "Subḥaana rabbiyal-a‘laa",
     "Glory be to my Lord, the Most High."
    ]
   ]
  ],
  [
   "Sitting between the two",
   "",
   [
    [
     "رَبِّ اغْفِرْ لِي، رَبِّ اغْفِرْ لِي",
     "Rabbighfir lee, rabbighfir lee",
     "My Lord, forgive me. My Lord, forgive me."
    ]
   ]
  ],
  [
   "Sitting: tashahhud",
   "After the second rak‘ah, and at the end",
   [
    [
     "التَّحِيَّاتُ لِلَّهِ، وَالصَّلَوَاتُ، وَالطَّيِّبَاتُ، السَّلَامُ عَلَيْكَ أَيُّهَا النَّبِيُّ وَرَحْمَةُ اللَّهِ وَبَرَكَاتُهُ، السَّلَامُ عَلَيْنَا وَعَلَى عِبَادِ اللَّهِ الصَّالِحِينَ، أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ، وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ",
     "At-taḥiyyaatu lillaah, waṣ-ṣalawaatu waṭ-ṭayyibaat. As-salaamu ‘alayka ayyuhan-nabiyyu wa raḥmatullaahi wa barakaatuh. As-salaamu ‘alaynaa wa ‘alaa ‘ibaadillaahiṣ-ṣaaliḥeen. Ash-hadu allaa ilaaha illallaah, wa ash-hadu anna muḥammadan ‘abduhoo wa rasooluh",
     "All greetings, prayers and good things are for Allah. Peace be upon you, O Prophet, and the mercy of Allah and His blessings. Peace be upon us and upon the righteous servants of Allah. I bear witness that there is no god but Allah, and I bear witness that Muhammad is His servant and messenger."
    ]
   ]
  ],
  [
   "Blessings on the Prophet",
   "In the last sitting",
   [
    [
     "اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ، وَعَلَى آلِ مُحَمَّدٍ، كَمَا صَلَّيْتَ عَلَى إِبْرَاهِيمَ، وَعَلَى آلِ إِبْرَاهِيمَ، إِنَّكَ حَمِيدٌ مَجِيدٌ، اللَّهُمَّ بَارِكْ عَلَى مُحَمَّدٍ، وَعَلَى آلِ مُحَمَّدٍ، كَمَا بَارَكْتَ عَلَى إِبْرَاهِيمَ، وَعَلَى آلِ إِبْرَاهِيمَ، إِنَّكَ حَمِيدٌ مَجِيدٌ",
     "Allaahumma ṣalli ‘alaa muḥammad, wa ‘alaa aali muḥammad, kamaa ṣallayta ‘alaa ibraaheem, wa ‘alaa aali ibraaheem, innaka ḥameedum-majeed. Allaahumma baarik ‘alaa muḥammad, wa ‘alaa aali muḥammad, kamaa baarakta ‘alaa ibraaheem, wa ‘alaa aali ibraaheem, innaka ḥameedum-majeed",
     "O Allah, send prayers upon Muhammad and the family of Muhammad, as You sent prayers upon Ibrahim and the family of Ibrahim. You are full of praise and majesty. O Allah, bless Muhammad and the family of Muhammad, as You blessed Ibrahim and the family of Ibrahim. You are full of praise and majesty."
    ]
   ]
  ],
  [
   "Ending the prayer",
   "Turn to the right, then to the left",
   [
    [
     "السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللَّهِ",
     "As-salaamu ‘alaykum wa raḥmatullaah",
     "Peace be upon you, and the mercy of Allah."
    ]
   ]
  ]
 ],
 "after": [
  [
   "After the prayer",
   "Astaghfirullaah three times, then once",
   [
    [
     "أَسْتَغْفِرُ اللَّهَ",
     "Astaghfirullaah",
     "I ask Allah for forgiveness."
    ],
    [
     "اللَّهُمَّ أَنْتَ السَّلَامُ، وَمِنْكَ السَّلَامُ، تَبَارَكْتَ يَا ذَا الْجَلَالِ وَالْإِكْرَامِ",
     "Allaahumma antas-salaam, wa minkas-salaam, tabaarakta yaa dhal-jalaali wal-ikraam",
     "O Allah, You are Peace, and from You comes peace. Blessed are You, O Possessor of majesty and honour."
    ]
   ]
  ],
  [
   "When breaking your fast",
   "At iftar",
   [
    [
     "ذَهَبَ الظَّمَأُ وَابْتَلَّتِ الْعُرُوقُ، وَثَبَتَ الْأَجْرُ إِنْ شَاءَ اللَّهُ",
     "Dhahabaẓ-ẓama’u wabtallatil-‘urooq, wa thabatal-ajru in shaa’allaah",
     "The thirst has gone, the veins are moist, and the reward is certain, if Allah wills."
    ]
   ]
  ]
 ],
 "adhkar": [
  {
   "t": "Ayat al-Kursi",
   "n": 1,
   "q": [
    [
     2,
     255
    ]
   ]
  },
  {
   "t": "The three short surahs",
   "w": "Al-Ikhlas, Al-Falaq and An-Nas. Say all three, then repeat.",
   "n": 3,
   "q": [
    [
     112,
     0
    ],
    [
     113,
     0
    ],
    [
     114,
     0
    ]
   ]
  },
  {
   "t": "Starting the morning",
   "te": "Starting the evening",
   "n": 1,
   "m": [
    "اللَّهُمَّ بِكَ أَصْبَحْنَا، وَبِكَ أَمْسَيْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ النُّشُورُ",
    "Allaahumma bika aṣbaḥnaa, wa bika amsaynaa, wa bika naḥyaa, wa bika namoot, wa ilaykan-nushoor",
    "O Allah, by You we have reached the morning and by You we reach the evening. By You we live and by You we die, and to You is the resurrection."
   ],
   "e": [
    "اللَّهُمَّ بِكَ أَمْسَيْنَا، وَبِكَ أَصْبَحْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ الْمَصِيرُ",
    "Allaahumma bika amsaynaa, wa bika aṣbaḥnaa, wa bika naḥyaa, wa bika namoot, wa ilaykal-maṣeer",
    "O Allah, by You we have reached the evening and by You we reached the morning. By You we live and by You we die, and to You is the return."
   ]
  },
  {
   "t": "Asking for forgiveness",
   "w": "Known as Sayyid al-istighfar.",
   "n": 1,
   "m": [
    "اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي، فَاغْفِرْ لِي، فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ",
    "Allaahumma anta rabbee laa ilaaha illaa ant, khalaqtanee wa ana ‘abduk, wa ana ‘alaa ‘ahdika wa wa‘dika mastaṭa‘t, a‘oodhu bika min sharri maa ṣana‘t, aboo’u laka bini‘matika ‘alayy, wa aboo’u bidhambee, faghfir lee, fa’innahoo laa yaghfirudh-dhunooba illaa ant",
    "O Allah, You are my Lord, there is no god but You. You created me and I am Your servant, and I keep Your covenant and promise as best I can. I seek refuge in You from the evil I have done. I acknowledge Your favour upon me and I acknowledge my sin, so forgive me, for no one forgives sins but You."
   ]
  },
  {
   "t": "Protection",
   "n": 3,
   "m": [
    "بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ، وَهُوَ السَّمِيعُ الْعَلِيمُ",
    "Bismillaahil-ladhee laa yaḍurru ma‘asmihee shay’un fil-arḍi wa laa fis-samaa’, wa huwas-samee‘ul-‘aleem",
    "In the name of Allah, with whose name nothing on earth or in heaven can harm, and He is the All-Hearing, the All-Knowing."
   ]
  },
  {
   "t": "Contentment",
   "n": 3,
   "m": [
    "رَضِيتُ بِاللَّهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِمُحَمَّدٍ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ نَبِيًّا",
    "Raḍeetu billaahi rabbaa, wa bil-islaami deenaa, wa bimuḥammadin ṣallallaahu ‘alayhi wa sallama nabiyyaa",
    "I am pleased with Allah as my Lord, with Islam as my religion, and with Muhammad, peace be upon him, as my Prophet."
   ]
  },
  {
   "t": "Refuge for the night",
   "n": 3,
   "only": "e",
   "m": [
    "أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ",
    "A‘oodhu bikalimaatillaahit-taammaati min sharri maa khalaq",
    "I seek refuge in the perfect words of Allah from the evil of what He has created."
   ]
  },
  {
   "t": "Praise",
   "w": "100 times is the full number. Fewer is fine while you build the habit.",
   "n": 100,
   "m": [
    "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ",
    "Subḥaanallaahi wa biḥamdih",
    "Glory and praise be to Allah."
   ]
  }
 ]
};
