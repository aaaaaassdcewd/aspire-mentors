/* Aspire i18n: RU (source) → KK / EN. Translates rendered text, placeholders and titles on the fly. */
(()=>{
const T=[
['Aspire — менторы FLL и FTC','Aspire — FLL және FTC менторлары','Aspire — FLL & FTC mentors'],
['Кто мы','Біз туралы','About us'],
['Как это работает','Қалай жұмыс істейді','How it works'],
['Мероприятия','Іс-шаралар','Events'],
['Вопросы','Сұрақтар','FAQ'],
['Контакты','Байланыс','Contacts'],
['Войти','Кіру','Log in'],
['Регистрация','Тіркелу','Sign up'],
['Мой кабинет','Жеке кабинет','My dashboard'],
['Менторы для команд','«Келешек» мектептерінің','Mentors for'],
['FLL и FTC','FLL және FTC','FLL & FTC'],
['школ «Келешек»','командаларына арналған менторлар','teams of Keleshek schools'],
['Aspire соединяет команды FIRST LEGO League Challenge и FIRST Tech Challenge из школ «Келешек мектебі» с опытными командами-наставниками. Создайте аккаунт, найдите ментора и приходите на наши мастер-классы.','Aspire «Келешек мектебі» мектептерінің FIRST LEGO League Challenge және FIRST Tech Challenge командаларын тәжірибелі тәлімгер-командалармен байланыстырады. Аккаунт ашып, ментор тауып, біздің шеберлік сабақтарымызға келіңіз.','Aspire connects FIRST LEGO League Challenge and FIRST Tech Challenge teams from «Keleshek mektebi» schools with experienced mentor teams. Create an account, find a mentor and join our workshops.'],
['Зарегистрировать команду','Команданы тіркеу','Register a team'],
['Стать ментором','Ментор болу','Become a mentor'],
['менторов','ментор','mentors'],
['команд FLL','FLL командасы','FLL teams'],
['команд FTC','FTC командасы','FTC teams'],
['Aspire — проект робототехнической команды Aspire FTC из Астаны для школ «Келешек мектебі».','Aspire — Астанадағы Aspire FTC робототехника командасының «Келешек мектебі» мектептеріне арналған жобасы.','Aspire is a project by the Aspire FTC robotics team from Astana for «Keleshek mektebi» schools.'],
['Амбассадоры Aspire','Aspire амбассадорлары','Aspire ambassadors'],
['Ребята, которые представляют проект в своих школах и городах.','Жобаны өз мектептері мен қалаларында таныстыратын жастар.','Students who represent the project in their schools and cities.'],
['Команда проекта','Жоба командасы','Project team'],
['Четыре шага от регистрации до первого занятия с наставником.','Тіркелуден тәлімгермен алғашқы сабаққа дейін төрт қадам.','Four steps from sign-up to your first session with a mentor.'],
['Аккаунт','Аккаунт','Account'],
['Команда или ментор создаёт аккаунт: email, пароль и короткий профиль.','Команда немесе ментор аккаунт ашады: email, құпиясөз және қысқа профиль.','A team or mentor creates an account: email, password and a short profile.'],
['Кабинет','Кабинет','Dashboard'],
['В кабинете видно всех проверенных менторов и другие команды FLL и FTC.','Кабинетте барлық тексерілген менторлар мен басқа FLL және FTC командалары көрінеді.','The dashboard shows all verified mentors and other FLL and FTC teams.'],
['Запрос','Сұраныс','Request'],
['Команда выбирает ментора и отправляет запрос. Ментор видит его у себя и принимает.','Команда ментор таңдап, сұраныс жібереді. Ментор оны өз кабинетінде көріп, қабылдайды.','The team picks a mentor and sends a request. The mentor sees it and accepts.'],
['Работа','Жұмыс','Work'],
['Переписывайтесь во встроенном чате или в Telegram и договаривайтесь о занятиях.','Ішкі чатта немесе Telegram-да хат алмасып, сабақтар туралы келісіңіз.','Chat in the built-in messenger or on Telegram and schedule sessions.'],
['Командам','Командаларға','For teams'],
['Ментор под вашу программу: FLL Challenge или FTC','Бағдарламаңызға сай ментор: FLL Challenge немесе FTC','A mentor for your program: FLL Challenge or FTC'],
['Помощь с роботом, кодом, Innovation Project и Core Values','Робот, код, Innovation Project және Core Values бойынша көмек','Help with the robot, code, Innovation Project and Core Values'],
['Чат с ментором прямо в кабинете','Ментормен чат тікелей кабинетте','Chat with your mentor right in the dashboard'],
['Запись на мастер-классы в один клик','Шеберлік сабақтарына бір басумен жазылу','One-click sign-up for workshops'],
['Менторам','Менторларға','For mentors'],
['Вы сами решаете, сколько команд взять','Қанша команда алатыныңызды өзіңіз шешесіз','You decide how many teams to take'],
['Запросы, контакты и чат с командами — в вашем кабинете','Сұраныстар, байланыстар және командалармен чат — кабинетіңізде','Requests, contacts and chat with teams — in your dashboard'],
['Значок «Сертифицированный ментор» в профиле — команды сразу видят, что вы проверенный наставник','Профильдегі «Сертификатталған ментор» белгісі — командалар сіздің тексерілген тәлімгер екеніңізді бірден көреді','A «Certified mentor» badge on your profile — teams instantly see you’re a verified mentor'],
['Мастер-классы и встречи для команд. Записаться можно после входа в аккаунт.','Командаларға арналған шеберлік сабақтары мен кездесулер. Аккаунтқа кірген соң жазылуға болады.','Workshops and meetups for teams. Log in to sign up.'],
['Загрузка…','Жүктелуде…','Loading…'],
['Один аккаунт на команду или на ментора. Профиль можно изменить в любой момент в кабинете.','Бір командаға немесе бір менторға — бір аккаунт. Профильді кабинетте кез келген уақытта өзгертуге болады.','One account per team or mentor. You can edit your profile any time in the dashboard.'],
['Команды — школы «Келешек мектебі» с командами FLL Challenge или FTC.','Командалар — FLL Challenge немесе FTC командалары бар «Келешек мектебі» мектептері.','Teams — «Keleshek mektebi» schools with FLL Challenge or FTC teams.'],
['Менторы — опытные команды FLL / FTC и наставники. Профиль появится в кабинетах команд после проверки организаторами.','Менторлар — тәжірибелі FLL / FTC командалары мен тәлімгерлер. Профиль ұйымдастырушылар тексергеннен кейін командалардың кабинетінде пайда болады.','Mentors — experienced FLL / FTC teams and coaches. Your profile appears to teams after the organizers review it.'],
['Телефон и Telegram команды видят только организаторы и ментор, которому команда отправила запрос. Список менторов и команд доступен только тем, кто вошёл в аккаунт.','Команданың телефоны мен Telegram-ын тек ұйымдастырушылар және команда сұраныс жіберген ментор көреді. Менторлар мен командалар тізімі тек аккаунтқа кіргендерге қолжетімді.','A team’s phone and Telegram are visible only to the organizers and the mentor the team sent a request to. The list of mentors and teams is available only to logged-in users.'],
['Вход','Кіру','Log in'],
['Я — команда','Мен — командамын','I’m a team'],
['Я — ментор','Мен — ментормын','I’m a mentor'],
['Кто вы','Сіз кімсіз','Who are you'],
['Пароль','Құпиясөз','Password'],
['не короче 8 символов','кемінде 8 таңба','at least 8 characters'],
['Создать аккаунт команды','Команда аккаунтын ашу','Create team account'],
['Создать аккаунт ментора','Ментор аккаунтын ашу','Create mentor account'],
['Забыли пароль? Напишите нам через форму в разделе','Құпиясөзді ұмыттыңыз ба? Бізге мына бөлімдегі форма арқылы жазыңыз:','Forgot your password? Write to us using the form in'],
['«Контакты»','«Байланыс»','«Contacts»'],
['организаторы выдадут временный пароль.','ұйымдастырушылар уақытша құпиясөз береді.','the organizers will issue a temporary password.'],
['Частые вопросы','Жиі қойылатын сұрақтар','Frequently asked questions'],
['Есть вопрос, хотите провести мастер-класс или стать партнёром проекта? Напишите нам.','Сұрағыңыз бар ма, шеберлік сабағын өткізгіңіз немесе жобаның серіктесі болғыңыз келе ме? Бізге жазыңыз.','Have a question, want to run a workshop or partner with us? Write to us.'],
['Имя','Аты','Name'],
['Телефон, email или Telegram','Телефон, email немесе Telegram','Phone, email or Telegram'],
['Тема','Тақырып','Topic'],
['Вопрос','Сұрақ','Question'],
['Хочу стать партнёром или спонсором','Серіктес немесе демеуші болғым келеді','I want to become a partner or sponsor'],
['Хочу провести мастер-класс','Шеберлік сабағын өткізгім келеді','I want to run a workshop'],
['Восстановить пароль','Құпиясөзді қалпына келтіру','Reset password'],
['Другое','Басқа','Other'],
['Сообщение','Хабарлама','Message'],
['Отправить','Жіберу','Send'],
['Проект для школ «Келешек мектебі» · FIRST LEGO League Challenge и FIRST Tech Challenge','«Келешек мектебі» мектептеріне арналған жоба · FIRST LEGO League Challenge және FIRST Tech Challenge','A project for «Keleshek mektebi» schools · FIRST LEGO League Challenge and FIRST Tech Challenge'],
['Aspire — на главную','Aspire — басты бет','Aspire — home'],
['Меню','Мәзір','Menu'],
['Логотип Aspire','Aspire логотипі','Aspire logo'],
['Aspire — кабинет','Aspire — кабинет','Aspire — dashboard'],
['Помощь','Көмек','Help'],
['Выйти','Шығу','Log out'],
['Загрузка кабинета…','Кабинет жүктелуде…','Loading dashboard…'],
['Получаем профиль, менторов и команды.','Профиль, менторлар мен командаларды жүктеп жатырмыз.','Fetching your profile, mentors and teams.'],
['Сертификат Aspire','Aspire сертификаты','Aspire certificate'],
['Загрузка сертификата…','Сертификат жүктелуде…','Loading certificate…'],
['Сертификат не найден','Сертификат табылмады','Certificate not found'],
['Проверьте ссылку или обратитесь к организаторам Aspire.','Сілтемені тексеріңіз немесе Aspire ұйымдастырушыларына хабарласыңыз.','Check the link or contact the Aspire organizers.'],
['На сайт Aspire','Aspire сайтына','To the Aspire website'],
['Сертификат ментора','Ментор сертификаты','Mentor certificate'],
['Сертификат амбассадора','Амбассадор сертификаты','Ambassador certificate'],
['Сертифицированный ментор Aspire','Aspire сертификатталған менторы','Aspire Certified Mentor'],
['Амбассадор Aspire','Aspire амбассадоры','Aspire Ambassador'],
['Сертифицированный ментор','Сертификатталған ментор','Certified mentor'],
['Звезда сезона','Маусым жұлдызы','Star of the season'],
['Сертификат №','Сертификат №','Certificate No.'],
['Проект Aspire подтверждает, что','Aspire жобасы растайды:','The Aspire project certifies that'],
['Организаторы проекта Aspire','Aspire жобасының ұйымдастырушылары','Aspire project organizers'],
['Aspire FTC · Астана','Aspire FTC · Астана','Aspire FTC · Astana'],
['Проверка подлинности','Түпнұсқалығын тексеру','Verify'],
['Скачать PDF / распечатать','PDF жүктеу / басып шығару','Download PDF / print'],
['Робот','Робот','Robot'],
['Программирование','Бағдарламалау','Programming'],
['Мастер-классы','Шеберлік сабақтары','Workshops'],
['Открыть кружок','Үйірме ашу','Start a club'],
['Название команды','Команда атауы','Team name'],
['Например, Keleshek Bots','Мысалы, Keleshek Bots','e.g. Keleshek Bots'],
['Программа','Бағдарлама','Program'],
['Номер команды','Команда нөмірі','Team number'],
['если есть','бар болса','if any'],
['Участников','Қатысушылар саны','Members'],
['Школа «Келешек»','«Келешек» мектебі','Keleshek school'],
['Название школы','Мектеп атауы','School name'],
['Город','Қала','City'],
['Астана','Астана','Astana'],
['Тренер / ответственный','Жаттықтырушы / жауапты','Coach / contact person'],
['Имя и фамилия','Аты-жөні','Full name'],
['Телефон или WhatsApp','Телефон немесе WhatsApp','Phone or WhatsApp'],
['видит только ваш ментор','тек менторыңыз көреді','visible only to your mentor'],
['необязательно','міндетті емес','optional'],
['Опыт команды','Команда тәжірибесі','Team experience'],
['Первый сезон','Алғашқы маусым','First season'],
['1–2 сезона','1–2 маусым','1–2 seasons'],
['3 сезона и больше','3 маусым және одан көп','3 seasons or more'],
['С чем нужна помощь','Не бойынша көмек керек','What you need help with'],
['Комментарий для ментора','Менторға арналған пікір','Note for the mentor'],
['Что важно знать ментору','Менторға не білу маңызды','What the mentor should know'],
['Команда / имя ментора','Команда / ментордың аты','Team / mentor name'],
['Например, Spirit','Мысалы, Spirit','e.g. Spirit'],
['Ваш опыт','Тәжірибеңіз','Your experience'],
['Индивидуальный наставник','Жеке тәлімгер','Individual mentor'],
['Формат','Формат','Format'],
['Офлайн и онлайн','Офлайн және онлайн','Offline and online'],
['Только офлайн','Тек офлайн','Offline only'],
['Только онлайн','Тек онлайн','Online only'],
['Сколько команд готовы взять','Қанша команда ала аласыз','How many teams you can take'],
['Каких команд готовы менторить','Қандай командаларға менторлық жасайсыз','Which teams you can mentor'],
['Направления','Бағыттар','Areas'],
['Достижения','Жетістіктер','Achievements'],
['Награды, сезоны, турниры','Марапаттар, маусымдар, турнирлер','Awards, seasons, tournaments'],
['телефон или Telegram обязательно','телефон немесе Telegram міндетті','phone or Telegram required'],
['видно командам в кабинете','командаларға кабинетте көрінеді','visible to teams in the dashboard'],
['Другие контакты','Басқа байланыстар','Other contacts'],
['Instagram или сайт','Instagram немесе сайт','Instagram or website'],
['Телефон или Telegram','Телефон немесе Telegram','Phone or Telegram'],
['Сервер не ответил, попробуйте ещё раз.','Сервер жауап бермеді, қайталап көріңіз.','The server didn’t respond, please try again.'],
['янв','қаң','Jan'],['фев','ақп','Feb'],['мар','нау','Mar'],['апр','сәу','Apr'],['мая','мам','May'],['июн','мау','Jun'],['июл','шіл','Jul'],['авг','там','Aug'],['сен','қыр','Sep'],['окт','қаз','Oct'],['ноя','қар','Nov'],['дек','жел','Dec'],
['вс','жс','Sun'],['пн','дс','Mon'],['вт','сс','Tue'],['ср','ср','Wed'],['чт','бс','Thu'],['пт','жм','Fri'],['сб','сб','Sat'],
['Мест нет','Орын жоқ','Full'],
['Проверьте email.','Email-ді тексеріңіз.','Check your email.'],
['Пароль должен быть не короче 8 символов.','Құпиясөз кемінде 8 таңба болуы керек.','The password must be at least 8 characters.'],
['Заполните поле','Өрісті толтырыңыз','Fill in the field'],
['Введите email и пароль.','Email мен құпиясөзді енгізіңіз.','Enter your email and password.'],
['Заполните имя, контакт и сообщение.','Атыңызды, байланысыңызды және хабарламаны толтырыңыз.','Fill in your name, contact and message.'],
['Спасибо! Сообщение отправлено, мы ответим по указанному контакту.','Рақмет! Хабарлама жіберілді, көрсетілген байланыс арқылы жауап береміз.','Thank you! Your message has been sent, we’ll reply to the contact you gave.'],
['Скоро анонсируем','Жақында жариялаймыз','Coming soon'],
['Ближайшие мастер-классы появятся здесь. Зарегистрируйтесь, чтобы записываться в один клик.','Жақын шеберлік сабақтары осында пайда болады. Бір басумен жазылу үшін тіркеліңіз.','Upcoming workshops will appear here. Sign up to register in one click.'],
['Зарегистрироваться и записаться','Тіркеліп, жазылу','Sign up and register'],
['Записаться в кабинете','Кабинетте жазылу','Register in the dashboard'],
['Подробнее','Толығырақ','Details'],
['Телефон','Телефон','Phone'],
['Не удалось загрузить','Жүктеу мүмкін болмады','Couldn’t load'],
['Обновите страницу.','Бетті жаңартыңыз.','Refresh the page.'],
['Не удалось загрузить кабинет','Кабинетті жүктеу мүмкін болмады','Couldn’t load the dashboard'],
['Обновите страницу через минуту.','Бір минуттан кейін бетті жаңартыңыз.','Refresh the page in a minute.'],
['Сообщения','Хабарламалар','Messages'],
['Менторы','Менторлар','Mentors'],
['Команды FLL и FTC','FLL және FTC командалары','FLL & FTC teams'],
['Мой профиль','Менің профилім','My profile'],
['Запросы','Сұраныстар','Requests'],
['Другие менторы','Басқа менторлар','Other mentors'],
['Команда','Команда','Team'],
['Ментор','Ментор','Mentor'],
['Ментор не выбран','Ментор таңдалмаған','No mentor yet'],
['Выберите ментора во вкладке «Менторы».','«Менторлар» қойындысынан ментор таңдаңыз.','Choose a mentor in the «Mentors» tab.'],
['Запрос отправлен','Сұраныс жіберілді','Request sent'],
['Ваш ментор','Сіздің менторыңыз','Your mentor'],
['Написать','Жазу','Message'],
['Отказ','Бас тартты','Declined'],
['Профиль одобрен','Профиль мақұлданды','Profile approved'],
['На проверке','Тексерілуде','Under review'],
['Организаторы проверят профиль, после этого команды увидят вас и смогут отправлять запросы.','Ұйымдастырушылар профиліңізді тексереді, содан кейін командалар сізді көріп, сұраныс жібере алады.','The organizers will review your profile, then teams will see you and be able to send requests.'],
['Мой сертификат','Менің сертификатым','My certificate'],
['Отменить','Болдырмау','Cancel'],
['Отказал','Бас тартты','Declined'],
['Свободных мест нет','Бос орын жоқ','No free slots'],
['Менторит','Менторлық','Mentors'],
['свободно мест','бос орын','free slots'],
['Свободно мест','Бос орын','Free slots'],
['Записались','Жазылғандар','Signed up'],
['Выбрать вместо текущего','Қазіргінің орнына таңдау','Choose instead'],
['Выбрать ментором','Ментор етіп таңдау','Choose as mentor'],
['Есть ментор','Менторы бар','Has a mentor'],
['Нужна помощь','Көмек керек','Needs help with'],
['участников','қатысушы','members'],
['Ничего не найдено','Ештеңе табылмады','Nothing found'],
['Измените поиск или фильтры.','Іздеуді немесе сүзгілерді өзгертіңіз.','Change your search or filters.'],
['Менторов пока нет','Әзірге менторлар жоқ','No mentors yet'],
['Организаторы проверяют заявки менторов. Загляните сюда позже.','Ұйымдастырушылар менторлардың өтінімдерін тексеруде. Кейінірек қараңыз.','The organizers are reviewing mentor applications. Check back later.'],
['Других команд пока нет','Әзірге басқа командалар жоқ','No other teams yet'],
['Как только зарегистрируются новые команды, они появятся здесь.','Жаңа командалар тіркелген бойда осында пайда болады.','New teams will appear here as soon as they sign up.'],
['Комментарий','Пікір','Note'],
['Принять','Қабылдау','Accept'],
['Отказать','Бас тарту','Decline'],
['Вы ментор этой команды','Сіз осы команданың менторысыз','You mentor this team'],
['Отказано','Бас тартылды','Declined'],
['Запросов пока нет','Әзірге сұраныстар жоқ','No requests yet'],
['Когда команда выберет вас ментором, запрос появится здесь вместе с её контактами.','Команда сізді ментор етіп таңдағанда, сұраныс оның байланыстарымен бірге осында пайда болады.','When a team chooses you as a mentor, the request will appear here with its contacts.'],
['Сначала организаторы одобрят ваш профиль.','Алдымен ұйымдастырушылар профиліңізді мақұлдайды.','First the organizers will approve your profile.'],
['Пока нет мероприятий','Әзірге іс-шаралар жоқ','No events yet'],
['Когда организаторы объявят мастер-класс, он появится здесь, и на него можно будет записаться.','Ұйымдастырушылар шеберлік сабағын жариялағанда, ол осында пайда болады және оған жазылуға болады.','When the organizers announce a workshop, it will appear here and you’ll be able to sign up.'],
['Записаться','Жазылу','Sign up'],
['Вы записаны','Сіз жазылдыңыз','You’re signed up'],
['Отменить запись','Жазылудан бас тарту','Cancel sign-up'],
['Профиль','Профиль','Profile'],
['Сменить пароль','Құпиясөзді өзгерту','Change password'],
['Текущий пароль','Қазіргі құпиясөз','Current password'],
['Новый пароль','Жаңа құпиясөз','New password'],
['не короче 8','кемінде 8','at least 8'],
['Сохранить','Сақтау','Save'],
['Диалоги','Диалогтар','Conversations'],
['Выберите диалог','Диалогты таңдаңыз','Select a conversation'],
['Сообщения хранятся в кабинете, их видите только вы и собеседник.','Хабарламалар кабинетте сақталады.','Messages are stored in your dashboard.'],
['Писать в этот диалог сейчас нельзя.','Бұл диалогқа қазір жазу мүмкін емес.','You can’t write in this conversation right now.'],
['Сообщений пока нет. Напишите первым!','Әзірге хабарламалар жоқ. Бірінші болып жазыңыз!','No messages yet. Be the first to write!'],
['Сообщение… (Enter — отправить)','Хабарлама… (Enter — жіберу)','Message… (Enter to send)'],
['Организаторы проекта могут просматривать переписку, чтобы общение оставалось безопасным.','Қарым-қатынас қауіпсіз болуы үшін жоба ұйымдастырушылары хат алмасуды көре алады.','Project organizers may view conversations to keep communication safe.'],
['Начните диалог кнопкой «Написать» на карточке ментора.','Ментор карточкасындағы «Жазу» батырмасымен диалог бастаңыз.','Start a conversation with the «Message» button on a mentor’s card.'],
['Здесь появятся сообщения от команд. Написать команде можно с её карточки.','Командалардан келген хабарламалар осында пайда болады. Командаға оның карточкасынан жазуға болады.','Messages from teams will appear here. You can write to a team from its card.'],
['Вы','Сіз','You'],
['Поиск по названию, школе или городу','Атауы, мектебі немесе қаласы бойынша іздеу','Search by name, school or city'],
['Поиск','Іздеу','Search'],
['Все направления','Барлық бағыттар','All areas'],
['Направление','Бағыт','Area'],
['Запрос отправлен. Ментор увидит его в своём кабинете.','Сұраныс жіберілді. Ментор оны өз кабинетінде көреді.','Request sent. The mentor will see it in their dashboard.'],
['Запрос отменён.','Сұраныс болдырылмады.','Request cancelled.'],
['Готово! Команда увидит, что вы её ментор.','Дайын! Команда сіздің оның менторы екеніңізді көреді.','Done! The team will see that you’re their mentor.'],
['Вы записаны на мероприятие.','Сіз іс-шараға жазылдыңыз.','You’re signed up for the event.'],
['Запись отменена.','Жазылу болдырылмады.','Sign-up cancelled.'],
['Запрос отклонён.','Сұраныс қабылданбады.','Request declined.'],
['Профиль сохранён.','Профиль сақталды.','Profile saved.'],
['Название','Атауы','Name'],
['Школа','Мектеп','School'],
['Тренер','Жаттықтырушы','Coach'],
['Как связаться','Қалай байланысуға болады','How to contact'],
['Неверный email или пароль.','Email немесе құпиясөз қате.','Wrong email or password.'],
['Выберите, кто вы: команда или ментор.','Кім екеніңізді таңдаңыз: команда немесе ментор.','Choose who you are: a team or a mentor.'],
['Аккаунт с таким email уже есть. Войдите.','Бұл email-мен аккаунт бар. Кіріңіз.','An account with this email already exists. Log in.'],
['Укажите телефон или Telegram.','Телефон немесе Telegram көрсетіңіз.','Enter a phone or Telegram.'],
['Заполните обязательные поля.','Міндетті өрістерді толтырыңыз.','Fill in the required fields.'],
['В режиме администратора пароль менять нельзя.','Әкімші режимінде құпиясөзді өзгертуге болмайды.','The password can’t be changed in admin mode.'],
['Текущий пароль неверный.','Қазіргі құпиясөз қате.','The current password is wrong.'],
['Новый пароль короче 8 символов.','Жаңа құпиясөз 8 таңбадан қысқа.','The new password is shorter than 8 characters.'],
['Ментор не найден.','Ментор табылмады.','Mentor not found.'],
['Этот ментор не берёт команды вашей программы.','Бұл ментор сіздің бағдарламаңыздың командаларын алмайды.','This mentor doesn’t take teams from your program.'],
['У вас уже есть ментор. Сначала откажитесь от текущего.','Сізде ментор бар. Алдымен қазіргісінен бас тартыңыз.','You already have a mentor. Cancel the current one first.'],
['Мероприятие не найдено.','Іс-шара табылмады.','Event not found.'],
['Запись на это мероприятие закрыта.','Бұл іс-шараға жазылу жабық.','Sign-up for this event is closed.'],
['Мест больше нет.','Орын қалмады.','No more places.'],
['Команда не найдена.','Команда табылмады.','Team not found.'],
['Запрос не найден.','Сұраныс табылмады.','Request not found.'],
['Все места заняты. Увеличьте число команд в профиле.','Барлық орын толды. Профильде командалар санын көбейтіңіз.','All slots are taken. Increase the number of teams in your profile.'],
['Собеседник не найден.','Әңгімелесуші табылмады.','Contact not found.'],
['Аккаунт удалён','Аккаунт жойылған','Account deleted'],
['Пустое сообщение.','Хабарлама бос.','Empty message.'],
['Писать можно только между командой и одобренным ментором.','Тек команда мен мақұлданған ментор арасында жазуға болады.','Messages are allowed only between a team and an approved mentor.'],
['Мы помогаем командам FIRST LEGO League Challenge и FIRST Tech Challenge найти опытных наставников. Менторы — команды и тренеры, которые уже прошли сезоны и готовы делиться опытом: как собрать и запрограммировать робота, подготовить Innovation Project и показать Core Values на соревнованиях.','Біз FIRST LEGO League Challenge және FIRST Tech Challenge командаларына тәжірибелі тәлімгер табуға көмектесеміз. Менторлар — маусымдардан өтіп, тәжірибесімен бөлісуге дайын командалар мен жаттықтырушылар: роботты қалай құрастырып, бағдарламалау, Innovation Project дайындау және жарыстарда Core Values көрсету.','We help FIRST LEGO League Challenge and FIRST Tech Challenge teams find experienced mentors. Mentors are teams and coaches who have been through seasons and are ready to share how to build and program a robot, prepare an Innovation Project and show Core Values at competitions.'],
['Кроме наставничества мы проводим мастер-классы и помогаем открывать кружки робототехники в школах.','Тәлімгерліктен бөлек, біз шеберлік сабақтарын өткіземіз және мектептерде робототехника үйірмелерін ашуға көмектесеміз.','Beyond mentoring, we run workshops and help schools start robotics clubs.'],
['Наставничество','Тәлімгерлік','Mentoring'],
['Каждая команда выбирает ментора под свою программу и задачи.','Әр команда өз бағдарламасы мен міндеттеріне сай ментор таңдайды.','Each team picks a mentor for its program and goals.'],
['Открытые занятия по роботу, коду, проекту и Core Values.','Робот, код, жоба және Core Values бойынша ашық сабақтар.','Open sessions on the robot, code, project and Core Values.'],
['Сообщество','Қауымдастық','Community'],
['Команды FLL и FTC видят друг друга и обмениваются опытом.','FLL және FTC командалары бір-бірін көріп, тәжірибе алмасады.','FLL and FTC teams see each other and share experience.'],
['Кто может зарегистрироваться?','Кім тіркеле алады?','Who can sign up?'],
['Команды FLL Challenge и FTC из школ «Келешек мектебі», а также опытные команды и наставники, которые хотят стать менторами.','«Келешек мектебі» мектептерінің FLL Challenge және FTC командалары, сондай-ақ ментор болғысы келетін тәжірибелі командалар мен тәлімгерлер.','FLL Challenge and FTC teams from «Keleshek mektebi» schools, as well as experienced teams and coaches who want to become mentors.'],
['Как выбрать ментора?','Менторды қалай таңдаймын?','How do I choose a mentor?'],
['Войдите в кабинет, откройте вкладку «Менторы» и нажмите «Выбрать ментором». Ментор увидит запрос и подтвердит его, после этого вы увидите его контакты.','Кабинетке кіріп, «Менторлар» қойындысын ашып, «Ментор етіп таңдау» батырмасын басыңыз. Ментор сұранысты көріп, растайды, содан кейін сіз оның байланыстарын көресіз.','Log in, open the «Mentors» tab and click «Choose as mentor». The mentor will see and confirm the request, then you’ll see their contacts.'],
['Я зарегистрировался ментором, но меня нет в списке','Мен ментор ретінде тіркелдім, бірақ тізімде жоқпын','I signed up as a mentor but I’m not on the list'],
['Профиль ментора сначала проверяют организаторы. После одобрения команды увидят вас в кабинете.','Ментор профилін алдымен ұйымдастырушылар тексереді. Мақұлданғаннан кейін командалар сізді кабинетте көреді.','Mentor profiles are reviewed by the organizers first. Once approved, teams will see you in their dashboard.'],
['Кто видит телефон команды?','Команданың телефонын кім көреді?','Who can see a team’s phone?'],
['Только организаторы и тот ментор, которому команда отправила запрос.','Тек ұйымдастырушылар және команда сұраныс жіберген ментор.','Only the organizers and the mentor the team sent a request to.'],
['Забыл пароль. Что делать?','Құпиясөзді ұмыттым. Не істеу керек?','I forgot my password. What should I do?'],
['Напишите нам через форму в разделе «Контакты» с email, на который зарегистрирован аккаунт. Организаторы выдадут временный пароль.','«Байланыс» бөліміндегі форма арқылы аккаунт тіркелген email-ді көрсетіп жазыңыз. Ұйымдастырушылар уақытша құпиясөз береді.','Write to us via the form in «Contacts» with the email your account is registered to. The organizers will issue a temporary password.'],
['Все','Барлығы','All'],
];
const LANGS=['ru','kk','en'],LBL={ru:'РУС',kk:'ҚАЗ',en:'ENG'};
const D={kk:new Map(),en:new Map()};for(const [r,k,e] of T){D.kk.set(r,k);D.en.set(r,e)}
const MON_G=['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
const MON_KK=['қаңтар','ақпан','наурыз','сәуір','мамыр','маусым','шілде','тамыз','қыркүйек','қазан','қараша','желтоқсан'];
const MON_EN=['January','February','March','April','May','June','July','August','September','October','November','December'];
const PROG=s=>/^(FLL Challenge|FTC)$/.test(s);
let L='ru';
try{const q=new URLSearchParams(location.search).get('lang');L=LANGS.includes(q)?q:(localStorage.getItem('aspire-lang')||'');}catch(_){}
if(!LANGS.includes(L)){const n=(navigator.language||'').toLowerCase();L=n.startsWith('kk')?'kk':n.startsWith('en')?'en':'ru'}

const w=(s)=>{if(L==='ru')return null;return D[L].get(s)??null};
const and=L=>L==='kk'?' және ':' and ';
function rules(s){
  let m;
  const t=x=>tr(x)??x;
  if((m=s.match(/^(.+) \((\d+)\)$/))&&w(m[1]))return `${w(m[1])} (${m[2]})`;
  if((m=s.match(/^из (\d+)$/)))return L==='kk'?`/ ${m[1]}`:`of ${m[1]}`;
  if((m=s.match(/^(\d+) из (\d+)$/)))return L==='kk'?`${m[1]} / ${m[2]}`:`${m[1]} of ${m[2]}`;
  if((m=s.match(/^(.+) и (.+)$/))&&PROG(m[1])&&PROG(m[2]))return m[1]+and(L)+m[2];
  if((m=s.match(/^Команда (FLL Challenge|FTC)$/)))return L==='kk'?`${m[1]} командасы`:`${m[1]} team`;
  if((m=s.match(/^менторит (.+)$/)))return (L==='kk'?'менторлық: ':'mentors ')+t(m[1]);
  if((m=s.match(/^Не берёт команды (.+)$/)))return L==='kk'?`${m[1]} командаларын алмайды`:`Doesn’t take ${m[1]} teams`;
  if((m=s.match(/^Команды видят вас в списке\. Занято мест: (\d+) из (\d+)\.$/)))return L==='kk'?`Командалар сізді тізімде көреді. Бос емес орын: ${m[1]} / ${m[2]}.`:`Teams can see you in the list. Slots taken: ${m[1]} of ${m[2]}.`;
  if((m=s.match(/^Ждём ответа от «(.+)»\.$/)))return L==='kk'?`«${m[1]}» жауабын күтудеміз.`:`Waiting for «${m[1]}» to reply.`;
  if((m=s.match(/^«(.+)» не может взять команду\. Выберите другого ментора\.$/)))return L==='kk'?`«${m[1]}» команданы ала алмайды. Басқа ментор таңдаңыз.`:`«${m[1]}» can’t take the team. Choose another mentor.`;
  if((m=s.match(/^Всего команд: FLL — (\d+), FTC — (\d+) \(вместе с вашей\)\. Контакты команд скрыты\.$/)))return L==='kk'?`Барлық командалар: FLL — ${m[1]}, FTC — ${m[2]} (сіздікімен бірге). Командалардың байланыстары жасырын.`:`Total teams: FLL — ${m[1]}, FTC — ${m[2]} (including yours). Team contacts are hidden.`;
  if((m=s.match(/^(\d{1,2}) ([а-я]+) (\d{4})( г\.)?$/))&&MON_G.includes(m[2])){const i=MON_G.indexOf(m[2]);return L==='kk'?`${m[3]} жылғы ${m[1]} ${MON_KK[i]}`:`${MON_EN[i]} ${m[1]}, ${m[3]}`}
  if((m=s.match(/^является сертифицированным ментором программы наставничества Aspire для команд FIRST LEGO League Challenge и FIRST Tech Challenge школ «Келешек мектебі»\.(?: Команд под наставничеством: (\d+)\.)?$/)))
    return (L==='kk'?'«Келешек мектебі» мектептерінің FIRST LEGO League Challenge және FIRST Tech Challenge командаларына арналған Aspire тәлімгерлік бағдарламасының сертификатталған менторы болып табылады.':'is a certified mentor of the Aspire mentoring program for FIRST LEGO League Challenge and FIRST Tech Challenge teams of «Keleshek mektebi» schools.')+(m[1]?(L==='kk'?` Тәлімгерліктегі командалар: ${m[1]}.`:` Teams mentored: ${m[1]}.`):'');
  if((m=s.match(/^является официальным амбассадором проекта Aspire и представляет программу наставничества FLL и FTC(?: в городе (.+))?\.$/)))
    return L==='kk'?`Aspire жобасының ресми амбассадоры болып табылады және FLL мен FTC тәлімгерлік бағдарламасын${m[1]?' '+m[1]+' қаласында':''} таныстырады.`:`is an official ambassador of the Aspire project and represents the FLL and FTC mentoring program${m[1]?' in '+m[1]:''}.`;
  if(s.includes(' — ')&&!s.includes(' · ')){const p=s.split(' — ');const q=p.map(x=>tr(x));if(q.some(Boolean))return p.map((x,i)=>q[i]??x).join(' — ')}
  if(s.includes(' · ')){const p=s.split(' · ');const q=p.map(x=>tr(x));if(q.some(Boolean))return p.map((x,i)=>q[i]??x).join(' · ')}
  if((m=s.match(/^([^:]{1,40}): (.+)$/s))&&w(m[1]))return `${w(m[1])}: ${tr(m[2])??m[2]}`;
  return null;
}
function tr(s){if(L==='ru'||!s)return null;const x=w(s);if(x!=null)return x;return rules(s)}
function trText(orig){
  const m=orig.match(/^([\s—·:]*)([\s\S]*?)([\s:·]*)$/);if(!m||!m[2])return orig;
  const r=tr(m[2].replace(/ /g,' '));return r==null?orig:m[1]+r+m[3];
}
const SKIP='script,style,textarea,.bub,.cbody b,#hello,#who,.name,[data-noi18n],.lsw';
const orig=new WeakMap();
function doText(n){
  const p=n.parentElement;if(!p||p.closest(SKIP))return;
  let o=orig.get(n);if(!o||n.data!==o.out)o={src:n.data};
  if(!/[А-Яа-яЁё]/.test(o.src)){orig.delete(n);return}
  if(p.tagName==='OPTION'&&!p.hasAttribute('value'))p.setAttribute('value',o.src.trim());
  const out=L==='ru'?o.src:trText(o.src);o.out=out;orig.set(n,o);if(n.data!==out)n.data=out;
}
const ATTRS=['placeholder','aria-label','title','alt'];
const aorig=new WeakMap();
function doEl(el){
  if(!el.hasAttribute||(el.closest&&el.closest('[data-noi18n],.lsw')))return;
  let st=aorig.get(el);
  for(const a of ATTRS){if(!el.hasAttribute(a))continue;st=st||{};const cur=el.getAttribute(a);
    let o=st[a];if(!o||cur!==o.out)o={src:cur};
    const out=L==='ru'?o.src:trText(o.src);o.out=out;st[a]=o;if(cur!==out)el.setAttribute(a,out)}
  if(st)aorig.set(el,st);
}
function walk(root){
  if(root.nodeType===3){doText(root);return}
  if(root.nodeType!==1)return;doEl(root);
  const it=document.createTreeWalker(root,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT);let n;
  while((n=it.nextNode()))n.nodeType===3?doText(n):doEl(n);
}
let titleSrc=null;
function doTitle(){const cur=document.title;if(titleSrc==null||cur!==doTitle.out)titleSrc=cur;const parts=titleSrc.split(' — ');
  const out=L==='ru'?titleSrc:(tr(titleSrc)??parts.map(p=>tr(p)??p).join(' — '));doTitle.out=out;if(cur!==out)document.title=out}
function apply(){document.documentElement.lang=L;walk(document.body);doTitle();
  for(const b of document.querySelectorAll('.lsw button'))b.setAttribute('aria-pressed',b.dataset.l===L)}
function setLang(l){L=l;try{localStorage.setItem('aspire-lang',l)}catch(_){}apply()}

const css=document.createElement('style');
css.textContent='.lsw{display:inline-flex;gap:2px;padding:3px;border:1px solid #2a3a63;border-radius:10px;background:#050912}.lsw button{min-height:30px;padding:0 9px;border:0;border-radius:7px;background:transparent;color:#8d9bbb;font:700 12px Manrope,sans-serif;cursor:pointer;letter-spacing:.04em}.lsw button[aria-pressed=true]{background:#1f6bff;color:#fff}.lsw.fixed{position:fixed;top:14px;right:14px;z-index:30}@media print{.lsw{display:none!important}}';
document.head.appendChild(css);
function switcher(){
  const s=document.createElement('div');s.className='lsw';s.setAttribute('role','group');s.setAttribute('aria-label','Language / Тіл / Язык');
  s.innerHTML=['kk','ru','en'].map(l=>`<button type="button" data-l="${l}" aria-pressed="${l===L}">${LBL[l]}</button>`).join('');
  s.addEventListener('click',e=>{const b=e.target.closest('[data-l]');if(b)setLang(b.dataset.l)});
  const links=document.querySelector('nav .links');
  if(links){const cta=links.querySelector('.navcta');links.insertBefore(s,cta||null)}else{s.classList.add('fixed');document.body.appendChild(s)}
}
let busy=false;
const mo=new MutationObserver(ms=>{if(busy)return;busy=true;try{for(const m of ms){if(m.type==='characterData')doText(m.target);else if(m.type==='attributes')doEl(m.target);else for(const n of m.addedNodes)walk(n)}doTitle()}finally{busy=false}});
function start(){switcher();apply();mo.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:ATTRS})}
document.readyState==='loading'?document.addEventListener('DOMContentLoaded',start):start();
window.AspireI18n={setLang,get lang(){return L}};
})();
