package mth.services;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import mth.models.Users;
import mth.repository.UsersRepository;

@Service
public class UsersService {
	
	@Autowired
	UsersRepository UR;
	
	@Autowired
	JwtService JWT;

	@PersistenceContext
	EntityManager entityManager;
		
	public Object signup(Users U)
	{
		Map<String, Object> response = new HashMap<>();
		try
		{
			Object id = UR.checkByEmail(U.getEmail());
			if(id != null)
			{				
				response.put("code", 501);
				response.put("message", "Email ID already registered");
			}
			else
			{
				// Role comes from frontend: 1 = Student, 2 = Staff
				U.setStatus(1);		//Make the status of the user as active
				
				UR.save(U);			//Insert into the database table (users)
				
				response.put("code", 200);
				response.put("message", "User account has been created.");
			}
		}catch(Exception e)
		{
			response.put("code", 500);
			response.put("message", e.getMessage());
		}
		return response;
	}
	
	public Object signin(Map<String, Object> data)
	{
		Map<String, Object> response = new HashMap<>();
		try
		{
			Object role = UR.validateCredentials(data.get("username").toString(), data.get("password").toString()); 	//Validate user name and password
			if(role != null)
			{
				response.put("code", 200);
				response.put("jwt", JWT.generateJWT(data.get("username"), role)); //Generate JWT token and return as response
			}
			else
			{
				response.put("code", 404);
				response.put("message", "Invalid Credentials!");
			}
		}catch(Exception e)
		{
			response.put("code", 500);
			response.put("message", e.getMessage());
		}
		return response;
	}

	public Object generateJwtToken(Map<String, Object> data)
	{
		Map<String, Object> response = new HashMap<>();
		try
		{
			String username = data.get("username").toString();
			String role = data.get("role").toString();
			String scope = data.get("scope").toString();

			response.put("code", 200);
			response.put("jwt", JWT.generateJWT(username, role, scope));
			response.put("message", "JWT token generated successfully.");
		}catch(Exception e)
		{
			response.put("code", 500);
			response.put("message", e.getMessage());
		}
		return response;
	}

	public Object validateJwtToken(Map<String, Object> data)
	{
		Map<String, Object> response = new HashMap<>();
		try
		{
			Map<String, Object> payload = JWT.validateJWT(data.get("token").toString());

			response.put("code", 200);
			response.put("message", "JWT token is valid.");
			response.put("values", payload);
		}catch(Exception e)
		{
			response.put("code", 401);
			response.put("message", e.getMessage());
		}
		return response;
	}
	
	@Transactional
	public Object uinfo(String token)
	{
		Map<String, Object> response = new HashMap<>();
		try
		{
			Map<String, Object> payload = JWT.validateJWT(token);
	        String email = (String) payload.get("username");
	        Users U = (Users) UR.findByEmail(email);
	        ensureUserManagerMappedForAdmin(U.getRole());
	        
	        List<Object> menuList = UR.getMenus(Long.valueOf(U.getRole()));
			
	        response.put("code", 200);
	        response.put("fullname", U.getFullname());
	        response.put("menulist", menuList);
		}catch(Exception e)
		{
			response.put("code", 500);
			response.put("message", e.getMessage());
		}
		return response;
	}

	public Object users(String token)
	{
		Map<String, Object> response = new HashMap<>();
		try
		{
			Map<String, Object> payload = JWT.validateJWT(token);
			Long role = Long.valueOf(payload.get("role").toString());

			List<Map<String, Object>> users = UR.findAll()
					.stream()
					.filter(user -> role == 3 || user.getStatus() == 1)
					.map(user -> {
						Map<String, Object> item = new HashMap<>();
						item.put("id", user.getId());
						item.put("fullname", user.getFullname());
						item.put("phone", user.getPhone());
						item.put("email", user.getEmail());
						item.put("role", user.getRole());
						item.put("status", user.getStatus());
						return item;
					})
					.toList();

			response.put("code", 200);
			response.put("users", users);
		}catch(Exception e)
		{
			response.put("code", 500);
			response.put("message", e.getMessage());
		}
		return response;
	}

	private void ensureUserManagerMappedForAdmin(int role)
	{
		if(role != 3)
			return;

		Number menuCount = (Number) entityManager
				.createNativeQuery("select count(*) from menus where mid = 4")
				.getSingleResult();
		if(menuCount.longValue() == 0)
		{
			entityManager
					.createNativeQuery("insert into menus(mid, menu, icon) values (4, 'User Manager', 'usermanager.png')")
					.executeUpdate();
		}

		Number mappingCount = (Number) entityManager
				.createNativeQuery("select count(*) from rolesmapping where role = 3 and mid = 4")
				.getSingleResult();
		if(mappingCount.longValue() == 0)
		{
			entityManager
					.createNativeQuery("insert into rolesmapping(role, mid) values (3, 4)")
					.executeUpdate();
		}
	}
}
