import type { RequestPriority, RequestStatus, Role } from '#shared/utils/constants'
import { statusLabels } from '#shared/utils/labels'
import type { Db } from '../utils/db'
import { hashPassword } from '../utils/password'

export const DEMO_PASSWORD = 'workflow123'

const customers = ['АО «Вектор»', 'ООО «Сфера»', 'ООО «Пульс»']
const categories = [
  'Доступ и учётные записи',
  'Отчёты и данные',
  'Оборудование',
  'Сеть и серверы',
  'Программное обеспечение',
  'Почта'
]

interface SeedUser {
  email: string
  name: string
  role: Role
  customer?: number
  active?: boolean
}

// номера клиентов и категорий ниже считаются с единицы
const users: SeedUser[] = [
  { email: 'admin@workflow.demo', name: 'Иван Админов', role: 'admin' },
  { email: 'operator@workflow.demo', name: 'Анна Кузнецова', role: 'operator' },
  { email: 'agent@workflow.demo', name: 'Брунгильда Брунгильдовна', role: 'agent' },
  { email: 'agent2@workflow.demo', name: 'Олег Семёнов', role: 'agent' },
  { email: 'agent3@workflow.demo', name: 'Олег Соколов', role: 'agent', active: false },
  { email: 'client@workflow.demo', name: 'Мария Смирнова', role: 'client', customer: 1 },
  { email: 'orlov@workflow.demo', name: 'Дмитрий Орлов', role: 'client', customer: 1 },
  { email: 'lebedev@workflow.demo', name: 'Игорь Лебедев', role: 'client', customer: 2 },
  { email: 'zakharova@workflow.demo', name: 'Елена Захарова', role: 'client', customer: 3 }
]

const MARIA = 'client@workflow.demo'
const ORLOV = 'orlov@workflow.demo'
const LEBEDEV = 'lebedev@workflow.demo'
const ZAKHAROVA = 'zakharova@workflow.demo'
const BRUN = 'agent@workflow.demo'
const OLEG = 'agent2@workflow.demo'

type Row = [
  id: number,
  title: string,
  author: string,
  assignee: string | null,
  status: RequestStatus,
  priority: RequestPriority,
  category: number,
  description: string,
  note?: string,
  comment?: [author: string, text: string]
]

const rows: Row[] = [
  [1042, 'Не работает доступ к CRM', MARIA, null, 'new', 'high', 1,
    'После обновления не удаётся войти в CRM. При попытке входа появляется сообщение «Доступ запрещён». Проблема затрагивает отдел продаж.', undefined,
    [MARIA, 'Не можем войти с рабочих компьютеров. Нужна помощь.']],
  [1041, 'Ошибка выгрузки отчёта', LEBEDEV, null, 'new', 'critical', 2,
    'При выгрузке ежемесячного отчёта система возвращает ошибку и файл не формируется. Отчёт нужен для закрытия периода.'],
  [1040, 'Подключение нового сотрудника', MARIA, BRUN, 'assigned', 'normal', 1,
    'Выходит новый сотрудник отдела логистики. Нужны учётная запись, почта и доступ к рабочим системам.'],
  [1039, 'Обновить сертификат', ZAKHAROVA, BRUN, 'waiting', 'high', 4,
    'Срок действия сертификата заканчивается на этой неделе. Нужны данные организации для выпуска нового.',
    'Ждём от клиента данные организации.', [BRUN, 'Запросила у клиента данные организации, жду ответа.']],
  [1038, 'Настроить резервное копирование', LEBEDEV, OLEG, 'in_progress', 'normal', 4,
    'Нужно настроить ежедневное копирование файлового сервера с хранением копий в течение тридцати дней.'],
  [1037, 'Сбой печати документов', ZAKHAROVA, BRUN, 'resolved', 'low', 3,
    'Документы из бухгалтерии не уходят на печать, очередь зависает.',
    'Перезапустили службу печати, очередь очищена.', [BRUN, 'Перезапустила службу печати, очередь очищена.']],
  [1036, 'Изменить права доступа', MARIA, null, 'new', 'normal', 1,
    'Сотрудника перевели в другой отдел, нужно изменить его права в общей папке.'],
  [1035, 'Ошибка авторизации в кабинете', ZAKHAROVA, BRUN, 'assigned', 'normal', 1,
    'Пользователи личного кабинета получают ошибку при входе по одноразовому коду.'],
  [1034, 'Подключить почтовый ящик', LEBEDEV, OLEG, 'closed', 'low', 6,
    'Нужен общий ящик для отдела закупок с доступом для трёх сотрудников.', 'Ящик создан, доступ выдан.'],
  [1033, 'Недоступен файловый сервер', MARIA, OLEG, 'in_progress', 'critical', 4,
    'С утра сотрудники не могут открыть общие папки. Работа бухгалтерии остановлена.', undefined,
    [OLEG, 'Сервер перезагружен, проверяю состояние дисков.']],
  [1032, 'Изменить контакты компании', ZAKHAROVA, BRUN, 'closed', 'low', 5,
    'Обновить контактные данные в карточке компании и в подписи писем.', 'Контакты обновлены.'],
  [1031, 'Проверить интеграцию', LEBEDEV, OLEG, 'waiting', 'normal', 5,
    'Нужно проверить, что обмен данными между CRM и бухгалтерией работает без потерь.', 'Ждём от клиента описание формата обмена.'],
  [1030, 'Настроить VPN', ORLOV, null, 'new', 'high', 4,
    'Сотруднику нужен удалённый доступ к внутренним системам.'],
  [1029, 'Заменить картридж принтера', LEBEDEV, null, 'new', 'critical', 3,
    'В принтере на втором этаже закончился тонер, печать невозможна.'],
  [1028, 'Восстановить доступ к почте', ORLOV, BRUN, 'assigned', 'normal', 6,
    'Сотрудник не может войти в почту после смены пароля.'],
  [1027, 'Обновить антивирус', ZAKHAROVA, BRUN, 'waiting', 'normal', 5,
    'Нужно обновить антивирус на пяти рабочих станциях. Ждём окно для установки.', 'Ждём согласованного окна для установки.'],
  [1026, 'Подключить второй монитор', ZAKHAROVA, OLEG, 'in_progress', 'normal', 3,
    'Сотруднику нужен второй монитор для работы с таблицами.'],
  [1025, 'Проверить резервную копию', LEBEDEV, BRUN, 'resolved', 'low', 4,
    'Нужно убедиться, что последняя копия сервера восстанавливается без ошибок.',
    'Тестовое восстановление прошло успешно.', [BRUN, 'Тестовое восстановление прошло успешно.']],
  [1024, 'Настроить общую папку', ORLOV, null, 'new', 'normal', 1,
    'Для отдела закупок нужна общая папка с разграничением прав.'],
  [1023, 'Продлить сертификат', ZAKHAROVA, OLEG, 'assigned', 'high', 4,
    'Сертификат на внутренний портал заканчивается, нужен новый.'],
  [1022, 'Подключить IP-телефон', LEBEDEV, BRUN, 'closed', 'low', 3,
    'Новому сотруднику нужен IP-телефон на рабочем месте.', 'Телефон подключён и проверен.'],
  [1021, 'Исправить печать счетов', ORLOV, BRUN, 'in_progress', 'critical', 5,
    'Счета выводятся на печать с обрезанными полями, бухгалтерия не может отправить их клиентам.'],
  [1020, 'Настроить права в CRM', ZAKHAROVA, OLEG, 'closed', 'low', 1,
    'Менеджеру нужны права на просмотр отчётов в CRM.', 'Права выданы.'],
  [1019, 'Проверить синхронизацию', LEBEDEV, BRUN, 'waiting', 'normal', 5,
    'Нужно проверить, что данные между CRM и бухгалтерией синхронизируются без потерь.', 'Ждём ответа клиента по формату данных.']
]

export async function seedDatabase(db: Db) {
  const passwordHash = await hashPassword(DEMO_PASSWORD)
  const operator = 'operator@workflow.demo'

  await db.transaction(async (tx) => {
    for (const name of customers) await tx.query('INSERT INTO customers (name) VALUES ($1)', [name])
    for (const name of categories) await tx.query('INSERT INTO categories (name) VALUES ($1)', [name])

    const ids = new Map<string, number>()
    for (const u of users) {
      const [row] = await tx.query<{ id: number }>(
        `INSERT INTO users (email, name, password_hash, role, customer_id, active)
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
        [u.email, u.name, passwordHash, u.role, u.customer ?? null, u.active ?? true]
      )
      ids.set(u.email, row!.id)
    }
    const nameOf = (email: string) => users.find((u) => u.email === email)!.name
    const customerOf = (email: string) => users.find((u) => u.email === email)!.customer!

    const base = Date.now() - 26 * 3600000
    for (const [id, title, author, assignee, status, priority, category, description, note, comment] of rows) {
      const created = new Date(base - (1042 - id) * 210 * 60000)
      const at = (minutes: number) => new Date(created.getTime() + minutes * 60000).toISOString()
      const resolved = status === 'resolved' || status === 'closed'

      await tx.query(
        `INSERT INTO requests
           (id, title, description, status, priority, customer_id, category_id, author_id, assignee_id,
            resolution, wait_reason, close_reason, deadline, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $14)`,
        [
          id, title, description, status, priority,
          customerOf(author), category, ids.get(author), assignee ? ids.get(assignee) : null,
          resolved ? note ?? null : null,
          status === 'waiting' ? note ?? null : null,
          null,
          at(1440 + (id % 3) * 720),
          at(0)
        ]
      )

      const history = (text: string, actor: string | null, minutes: number) =>
        tx.query('INSERT INTO request_history (request_id, actor_id, text, created_at) VALUES ($1, $2, $3, $4)', [
          id, actor ? ids.get(actor) : null, text, at(minutes)
        ])

      const first = nameOf(author).split(' ')[0]!
      await history(`${first} ${/[ая]$/.test(first) ? 'создала' : 'создал'} заявку`, author, 0)
      if (assignee) await history(`Назначен исполнитель: ${nameOf(assignee)}`, operator, 10)
      if (status === 'in_progress') await history(`Статус изменён на «${statusLabels.in_progress}»`, assignee, 60)
      if (status === 'waiting') await history(`Статус изменён на «${statusLabels.waiting}»`, assignee, 90)
      if (status === 'resolved') await history('Заявка решена', assignee, 180)
      if (status === 'closed') await history('Заявка закрыта', operator, 240)

      if (comment) {
        await tx.query('INSERT INTO comments (request_id, author_id, text, created_at) VALUES ($1, $2, $3, $4)', [
          id, ids.get(comment[0]), comment[1], at(45)
        ])
      }
    }

    await tx.query(`SELECT setval(pg_get_serial_sequence('requests', 'id'), (SELECT max(id) FROM requests))`)
  })
}
