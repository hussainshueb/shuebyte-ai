// Naam dekhe gender anuman (Facebook gender na dile ba bhul dile kaje lage).
// Priority: /gender diye nije set kora > Shueb er /setgender > Facebook > naam dekhe anuman.

const FEMALE = new Set(`
fatema fatima ayesha aysha aisha khadija maryam mariam marium nusrat tasnim tasnia tanjila tanzila farzana farjana
sadia sabrina sumaiya sumaya sumaiyah afsana afroza afrin anika anica nafisa nabila nadia nazia nasrin nusaiba
jannat jannatul mim rima reema riya ria tania tanha tahmina shirin sharmin shanta shampa sonia sumi sultana
rumana ruma rupa lamia labiba lubna liza laila lima mehjabin mehzabin mahi maliha mahiya mithila moumita
munni moni mousumi rafia rabeya rokeya rokshana rukhsana salma sanjida sanjana shathi sathi shapla shila
tamanna taslima umme ummay israt ishrat jarin zarin zara sara sarah samia samiya sumona tasfia tahsin tahsina
nowshin naushin anjuman ananya anushka priya puja pooja dipa dipika rupali shreya sneha tithi trisha urmi
mitu mou mahmuda habiba hasina halima jasmin jesmin kulsum kohinoor lovely papia poly rehana rozina rubina
sabina shahana shahnaz shamima shormi sinthia sintia sneha sumaiyya tabassum tanisha tasnuva zannat zinat
nishat nishita nusrat noor nur nura ayrin airin fariha faria farhana hafsa hafsah humaira iffat jui juthi
lamisa maisha mysha mahira manha marjia orin prova rinti raisa ramisa raima saima samira shafa sinha snigdha
`.trim().split(/\s+/));

const MALE = new Set(`
muhammad mohammad mohammed md mohd abdul abdullah ahmed ahmad hasan hassan hossain hussain hosen rahim
karim rakib rakibul rafi rafiq rafsan rahat rasel russel rubel sakib shakib sabbir sajib shuvo shuvro shohag
tanvir tanveer tamim tahmid tausif tawsif touhid tuhin turjo nayeem nayem naim nahid nafis nafiz nabil
mahmud mahmudul mehedi mehdi minhaz mizan mizanur monir moniruzzaman masud mamun habib hamim hridoy hridoy
imran irfan ishtiak istiak jahid zahid jubayer zubayer jamal kamal kawsar kausar labib mahin maruf mashrafi
mushfiq mustafa nasir nazmul nur nurul omar omor rahul raihan rayhan riyad riad riyadh rizvi rony roni
saad sadman saif saiful salman sami sayem shafiq shahin shahriar shariar shawon shihab siam siyam sohel
sohan sumon tareq tarek tariq tushar ujjal wasim yasin yeasin zahin zubair arif ariful asif ashik ashiq
abir adnan afnan akash alif amin anik anis antu apon arafat arman ashraf atik ayan babu badhon bappy bijoy
biplob emon fahad fahim faisal farhan fardin faruk hridoy jisan joy kabir kafi milon mridul niloy nirob
noman parvez pavel polash rana rashed rayan redwan rifat ripon robin sabbir sajjad samir shanto shuvo sourav
sujon tanim tonmoy towhid ziad shueb
`.trim().split(/\s+/));

// Nam er shuru te thakle shudhu sure kore na (jemon "Md" chhele, "Mst/Most" meye)
const FEMALE_PREFIX = /^(mst|mosammat|mosammad|most|mrs|miss|ms|begum|umme|ummay|syeda|sayeda)\.?$/i;
const MALE_PREFIX = /^(md|mohd|mr|syed|sayed|sheikh|shekh|sk)\.?$/i;

/** "male" | "female" | "unknown" */
function guessFromName(name = "") {
  const words = String(name).toLowerCase().replace(/[^a-z\s.]/g, " ").split(/\s+/).filter(Boolean);
  if (!words.length) return "unknown";
  if (FEMALE_PREFIX.test(words[0])) return "female";
  if (MALE_PREFIX.test(words[0])) return "male";
  let f = 0, m = 0;
  for (const w of words.slice(0, 3)) {
    const x = w.replace(/\./g, "");
    if (FEMALE.has(x)) f++;
    if (MALE.has(x)) m++;
  }
  if (f > m) return "female";
  if (m > f) return "male";
  return "unknown";
}

const NORM = {
  male: "male", m: "male", boy: "male", chhele: "male", chele: "male", bhai: "male", he: "male",
  female: "female", f: "female", girl: "female", meye: "female", apu: "female", she: "female",
  reset: "reset", auto: "reset", clear: "reset",
};
const normalize = (s) => NORM[String(s || "").toLowerCase()] || null;

module.exports = { guessFromName, normalize };
