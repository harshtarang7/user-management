import client from "../../config/db.config";
import { UserListRequestDto } from "./dto/user.list.request";
import { UserListResponseDto } from "./dto/user.list.response";
import { UserLoginRequestDTO } from "./dto/user.login.request";
import { Iuser, UserLoginResponseDto } from "./dto/user.login.response";

export class UserService {
  constructor() { }

  async userLogin(dto: UserLoginRequestDTO): Promise<UserLoginResponseDto> {
    try {
      const existingUser = `
            SELECT *
            FROM public.users
            WHERE email = $1
              AND is_deleted = false
              AND active = true
            LIMIT 1
        `;

      const { rows } = await client.query(existingUser, [dto.email]);

      if (rows.length === 0) {
        throw new Error("no user exist with this email");
      }

      const user = rows[0];
      const otp = Math.floor(100000 + Math.random() * 900000);
      // const result = await client.query(existingUser)
      // user login ke liye 1 req, or otp random number send if email sahi ho to
      return {
        user,
        otp,
      };
    } catch (error) {
      throw error;
    }
  }

  async userList(dto: UserListRequestDto): Promise<UserListResponseDto> {
    const page = Math.max(1, Number(dto.page) || 1);
    const limit = Math.min(Math.max(Number(dto.limit) || 10, 1), 100);
    const offset = (page - 1) * limit;
    const searchTerm = dto.searchTerm?.trim();


    try {
      const params: (string | number)[] = [limit, offset];
      let searchFilter = "";

      if (searchTerm) {
        params.push(`%${searchTerm}%`);
        searchFilter = `
        AND (
          username ILIKE $3
          OR email ILIKE $3
        )
      `;
      }

      const query = `
      WITH user_count AS (
        SELECT COUNT(*)::int AS total
        FROM users
        WHERE active = true
        ${searchFilter}
      ),

      user_data AS (
        SELECT id, username, email, mobile
        FROM users
        WHERE active = true
        ${searchFilter}
        ORDER BY id ASC
        LIMIT $1 OFFSET $2
      )

      SELECT
        user_count.total,
        COALESCE(
          json_agg(user_data ORDER BY user_data.id)
            FILTER (WHERE user_data.id IS NOT NULL),
          '[]'::json
        ) AS users

      FROM user_count
      LEFT JOIN user_data ON TRUE
      GROUP BY user_count.total;
    `;

      const { rows } = await client.query(query, params);

      const result = rows[0];

      const total = result.total;

      return {
        users: result.users || [],
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      };
    } catch (error) {
      if (error instanceof Error) {
        throw error
      }
      throw error;
    }
  }

  async userDetails(userId: number): Promise<Iuser> {
    try {
      const userQuery = `
      SELECT * from users 
      WHERE users.id = $1
      `;

      const { rows } = await client.query(userQuery, [userId]);

      if (rows.length === 0) {
        throw new Error("No user exists with this ID");
      }

      return rows[0] as Iuser;
    } catch (error) {
      throw error;
    }
  }
}
