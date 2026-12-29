cmake_minimum_required(VERSION 3.24)
project(chronos LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

include(FetchContent)
FetchContent_Declare(googletest
  GIT_REPOSITORY https://github.com/google/googletest.git
  GIT_TAG v1.17.0)
set(gtest_force_shared_crt ON CACHE BOOL "" FORCE)
FetchContent_MakeAvailable(googletest)

enable_testing()
include(GoogleTest)

# Every file named something_test.cpp is picked up by itself.
file(GLOB ENGINE_TESTS CONFIGURE_DEPENDS engine/tests/*_test.cpp)
add_executable(engine_tests ${ENGINE_TESTS})
target_include_directories(engine_tests PRIVATE engine exchange)
target_link_libraries(engine_tests PRIVATE GTest::gtest_main)
gtest_discover_tests(engine_tests)

# Every file in tools/ becomes a small program.
file(GLOB TOOLS CONFIGURE_DEPENDS tools/*.cpp)
foreach(file ${TOOLS})
  get_filename_component(name ${file} NAME_WE)
  add_executable(${name} ${file})
  target_include_directories(${name} PRIVATE engine exchange)
endforeach()
