const OLC = require('open-location-code').OpenLocationCode;
const OpenLocationCode = new OLC();
const fs = require('fs');

const rawData = `Name,Address,Map Address (Plus Code),Rating,Reviews,Phone Number
Talukdar Auto Rice Mill (তালুকদার অটো রাইস মিল),N/A,PJ65+C2 Ishwarganj, 4.8,12,01712-152431
ইসমাইল অটোমেটিক রাইচ মিল,"Road, 2280",MJ64+XW Ishwarganj,N/A,5.0,1,01716-076443
মেসার্স মাসুম -মারুফ অটো রাইস মিল,N/A,JJJ5+4Q7,N/A,1.0,3,01751-816052
Purna Automatic Rice Mill (পূর্ণা অটোমেটিক রাইস মিল),N/A,QH2W+GMP,N/A,5.0,2,01712-775717
Chowdhury Auto Rice mill,"শাহ্গন্জ রোড, Gouripur 2270",QH2P+VF Gouripur,N/A,4.8,24,01712-846848
Uzzal Auto Rice Mill (উজ্জাল অটো রাইস মিল),Rampur - Gouripur Rd,QH2P+XV Gouripur,N/A,5.0,3,01913-969916
SARKER SUPER AUTO RICE MILL (সরকার সুপার অটো রাইস মিল),"Koltapara - Gouripur, Gouripur 2270",PHX3+HR Gouripur,N/A,5.0,4,N/A
RMG Agro International (আরএমজি অগ্র ইন্টারন্যাশনাল),"Koltapara - Gouripur, 2270",PHX2+FX Gouripur,N/A,5.0,7,01712-667890
Rabbi Auto Rice Mill (রাববী অটো রাইস মিল),MM27+7JV 3no. Sarisha Union,MM27+7JV,N/A,N/A,N/A,N/A
Islam auto rice mill (ইসলাম অটো রাইস মিল),Achintapur,QJ57+Q8P,N/A,5.0,1,01717-712263
M/S Basak super automatic rice mill (এম/এস বসাক সুপার অটোমেটিক রাইস মিল),Gouripur,QH6F+7G6,N/A,5.0,1,01712-409946
M/S DIPA RIPA AUTO RICE MILL (দীপা রিপা অটো রাইস মিল),Achintapur,QJ67+6W,N/A,5.0,6,01716-876670
মেসার্স পাল অটো রাইছ মিল,N/A,QH6G+JC6,N/A,4.0,1,N/A
Jisam Auto Rice Mill & Agro Food (জিসাম অটো রাইস মিল & অগ্র ফুড),Koltapara 2270,PGQG+G4 Koltapara,N/A,5.0,13,01914-979060
Meem Rice Mill (মীম রাইস মিল),"Shahaganj - Madhupur Rd, 2223",HGWX+XJ6,N/A,5.0,2,N/A
শিল্প মো:আব্দুল খালেক অটো রাইস মেইল,মাংগপর ভুবন,PMPR+VR Ghaterkona,N/A,N/A,N/A,N/A
হাসিম অটো ড্রায়ার রাইস মিল,"সিরতা, Mymensingh 2200",PF5F+2F Charnilakshia Batipara,N/A,1.0,1,01712-251405
Shomser Auto Rice Mill (সমসের অটো রাইস মিল),N/A,PFVF+FX3,N/A,5.0,1,01770-086536
জালাল উদ্দিন রাইস মিল,"গফরগাঁও মহাসড়ক, Mymensingh",MF95+QPW,N/A,4.8,4,N/A
Sardar Auto Rice Mill (সরদার অটো রাইস মিল),"Ahammadabad - Baraigaon Bazar Rd, 2221",JFFG+89P,N/A,4.7,3,N/A
"মেসার্স চুমকি, অটো রাইছ মিল",N/A,PFWC+J8H,N/A,N/A,N/A,N/A
Polash Auto Rice Mill (পলাশ অটো রাইস মিল),N/A,QF39+C2M,N/A,4.0,2,01842-008726
Kabir Auto Rice mill (কবির অটো রাইস মিল),N/A,JFJ6+5GP,N/A,N/A,N/A,01711-985504
Bishwambhar agro int and auto ricemill (বিশ্বম্ভর অগ্র ইন্ট অ্যান্ড অটো রাইসমিল),"Gastola bazar, Mymensingh - Sunamganj Rd, Mymensingh 2200",QFPP+93 Kashi Ganj,N/A,4.5,2,01711-660797
Talukder Auto Rice Mill (তালুকদের অটো রাইস মিল),N/A,QFMJ+MPG,N/A,5.0,3,01917-467249
Hazi Agro Industries Ltd (হাজী অগ্র ইন্ডাস্ট্রিজ এলটিডি),"Noorani Nagar, Shamvugon, Mymensingh Bangladesh, 2203",QF55+3VH,N/A,4.0,5,N/A
মেসার্স মা অটো রাইস মিল,গজহরপুর,RG79+WP5,N/A,3.5,4,N/A
Hazi Jonab Ali Oto Rice Mill (হাজী জনাব আলী অত রাইস মিল),Mymensingh,QFF7+RQJ,N/A,5.0,1,N/A
Hazi Habibur Rahman Oto Rice Mill (হাজী হাবিবুর রাহমান অত রাইস মিল),Mymensingh,QFF7+VF Shomvugang,N/A,N/A,N/A,N/A
Jom Jom Auto Rice Mill (জম জম অটো রাইস মিল),N/A,RHQR+6G9,N/A,N/A,N/A,N/A
Maa-Kalli Rice Mill & Agro (মা কালী অটো রাইস মিল),"Balipara Bridge, 2222",HG37+42 1 No. Rasulpur Union,N/A,5.0,3,01991-742039
"মেসার্স আকবর অটো রাইস মিলস্ ,আলহাজ্ব আজাহার আলী,","western market, Shomvugang",QC7W+X7 Shomvugang,N/A,3.3,4,01711-349839
ভাই ভাই অটো রাইস মিল,Shamganj,RHVQ+X4,N/A,N/A,N/A,N/A
Millers Limited,"Raghurampur, Shomvugang",QCCW+6XG,N/A,N/A,N/A,N/A
Moti Auto Rice Mill,"Shamganj, bangladesh 2411",RHVQ+V2 Shamganj,N/A,4.3,6,01711-683003
MS SABUJ AUTO RICE MILL,"Netrakona Mymensingh Rd, Shamganj",RHWM+3H8,N/A,4.6,5,01715-155974
মেসার্স হাজী অটো রাইস মিল,N/A,RHWF+48M,N/A,N/A,N/A,01595-626523
New Arafat Major Auto Rice Mill (নিউ আরাফাত মেজর অটো রাইস মিল),N/A,RHWR+WR Shamganj,N/A,5.0,1,01713-580606
Arif auto rice mill (আরিফ অটো রাইস মিল),Sherpur - Mymensingh Hwy,QCGW+M8C,N/A,4.8,6,N/A
বিশুর রাইস্ মিল,N/A,QCGW+P7W,N/A,3.3,4,N/A
মেসার্স লিনাত অটো এন্ড সটিংরাইস মিল,N/A,VJ2H+6HV,N/A,N/A,N/A,N/A
Akota Automatic Rice Mills Ltd. (আকতা অটোমেটিক রাইস মিলস এলটিডি.),Hironpur,VJ2H+CX3,N/A,3.8,5,01970-526242
হাজী ওমর আলী আটো রাইস মিল,N/A,QCPV+7J4,N/A,3.3,3,N/A
ব্রাদার্স মেজর অটো রাইস মিল লিমিটেড,Hironpur 2410,VJ2W+2R7,N/A,4.6,13,01617-200662
Shakib Auto Rice Mill,Churkhai,MCF5+737,N/A,4.5,4,N/A
Bhai Bhai Auto Rice Mill(Lutfor House) (ভাই ভাই অটো রাইস মিল),Churkhai,MCF3+XX3,N/A,3.4,7,01718-187010
Sonali Auto Rice Mill,"Hridoy Saw Mill, Dhaka - Mymensingh Rd, Churkhai",MCF3+3Q Churkhai,N/A,N/A,N/A,N/A
Al madina Auto Rice Mill (অ্যাল মদীনা অটো রাইস মিল),Churkhai,MCF3+8MH,N/A,5.0,4,01711-233034
রহমান অটো রাইস মিল,Churkhai,MCF3+8GV,N/A,N/A,N/A,N/A
শাহ্ সুলতান অটো রাইস মিল,বৌলাম হিরনপুর,VM23+PX Hironpur,N/A,5.0,1,01917-825679`;

// Using user's provided location as reference
const refLat = 24.6873408776257;
const refLng = 90.59403911140005;

// Parse simple CSV logic
const lines = rawData.split('\n').filter(l => l.trim() !== '');
const headers = lines[0].split(',');
const records = [];

for (let i = 1; i < lines.length; i++) {
    // Regex for parsing CSV correctly (handling quotes)
    const row = lines[i].match(/(".*?"|[^",\\s]+)(?=\\s*,|\\s*$)/g) || lines[i].split(',');
    
    // Fallback if regex fails to match standard CSV
    let cols = [];
    let inQuotes = false;
    let current = '';
    for (let char of lines[i]) {
        if (char === '"') inQuotes = !inQuotes;
        else if (char === ',' && !inQuotes) {
            cols.push(current);
            current = '';
        } else {
            current += char;
        }
    }
    cols.push(current);

    const name = cols[0]?.replace(/^"|"$/g, '').trim() || 'Unknown';
    const address = cols[1]?.replace(/^"|"$/g, '').trim() || 'N/A';
    const plusCodeRaw = cols[2]?.replace(/^"|"$/g, '').trim() || '';
    
    const phoneRaw = cols[cols.length - 1]?.replace(/^"|"$/g, '').trim();
    const phone = phoneRaw !== 'N/A' && phoneRaw ? phoneRaw : undefined;
    
    const reviews = cols[cols.length - 2]?.trim();
    const rating = cols[cols.length - 3]?.trim();

    // Extract plus code (first word usually)
    let plusCode = plusCodeRaw.split(' ')[0];
    
    let lat = 0, lng = 0;
    try {
        try {
            const decoded = OpenLocationCode.decode(plusCode);
            lat = decoded.latitudeCenter;
            lng = decoded.longitudeCenter;
        } catch (e) {
            const recovered = OpenLocationCode.recoverNearest(plusCode, refLat, refLng);
            const decoded = OpenLocationCode.decode(recovered);
            lat = decoded.latitudeCenter;
            lng = decoded.longitudeCenter;
        }
    } catch(e) {
        console.log("Error decoding:", plusCode, "for", name, e.message);
    }

    records.push({
        id: 'RM_' + (i).toString().padStart(3, '0'),
        name,
        owner: '',
        phone: phone !== 'N/A' && phone ? phone : undefined,
        address: address !== 'N/A' ? address : 'Mymensingh',
        area: plusCodeRaw.includes(' ') ? plusCodeRaw.split(' ').slice(1).join(' ') : 'Unknown',
        lat,
        lng,
        plusCode,
        type: name.toLowerCase().includes('auto') ? 'auto' : 'semi-auto',
        priority: rating && parseFloat(rating) >= 4.5 ? 'high' : 'medium',
        notes: rating !== 'N/A' ? 'Rating: ' + rating + ' (' + reviews + ' reviews)' : undefined
    });
}

fs.writeFileSync('mills.json', JSON.stringify(records, null, 2));
console.log('Saved to mills.json');
